import { expect, test, type Page } from "@playwright/test";

/**
 * 눈대중 문제에서 캔버스에 그려진 치수(mm)를 픽셀에서 읽는다.
 * 블록(청록색)의 한가운데 가로줄에서 가장 넓은 빈 구간이 길이 문제는 두 블록 사이 거리, 원 문제는 원의 지름이다.
 */
async function measureMm(page: Page): Promise<number> {
  return page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="board-canvas"]')!;
    const ctx = canvas.getContext("2d")!;
    const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const dpr = canvas.width / canvas.clientWidth;
    const isBlock = (x: number, y: number) => {
      const i = (y * width + x) * 4;
      return Math.abs(data[i] - 15) < 14 && Math.abs(data[i + 1] - 118) < 14 && Math.abs(data[i + 2] - 110) < 14;
    };
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (!isBlock(x, y)) continue;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    const row = Math.round((minY + maxY) / 2);
    let widest = 0;
    let run = 0;
    let seenBlock = false;
    for (let x = minX; x <= maxX; x++) {
      if (isBlock(x, row)) {
        if (seenBlock) widest = Math.max(widest, run);
        seenBlock = true;
        run = 0;
      } else {
        run++;
      }
    }
    return widest / dpr / (canvas.clientWidth / 300);
  });
}

async function playDraw(page: Page) {
  const prompt = await page.getByText(/(길이 \d+mm 직선|지름 Ø\d+mm 원)을 그리세요/).innerText();
  const circle = prompt.includes("지름");
  const target = Number(/(\d+)mm/.exec(prompt)![1]);
  const box = (await page.getByTestId("board-canvas").boundingBox())!;
  const scale = box.width / 300;
  if (circle) {
    // 원을 한 바퀴 그린다. 보정된 정원의 지름이 목표와 같아야 만점이다.
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    const r = (target / 2) * scale;
    await page.mouse.move(cx + r, cy);
    await page.mouse.down();
    for (let k = 1; k <= 48; k++) {
      const a = (k / 48) * Math.PI * 2;
      await page.mouse.move(cx + r * Math.cos(a), cy + r * Math.sin(a));
    }
    await page.mouse.up();
    await page.keyboard.press("Enter");
    return;
  }
  const y = box.y + box.height / 2;
  const x0 = box.x + 20;
  await page.mouse.move(x0, y);
  await page.mouse.down();
  await page.mouse.move(x0 + (target * scale) / 2, y, { steps: 4 });
  await page.mouse.move(x0 + target * scale, y, { steps: 4 });
  await page.mouse.up();
  await page.keyboard.press("Enter");
}

async function playEstimate(page: Page) {
  const submit = page.getByRole("button", { name: /^제출/ });
  const target = Math.round(await measureMm(page));
  await expect(submit).toBeEnabled({ timeout: 5000 });
  const current = Number((await page.getByTestId("estimate-value").innerText()).replace(/\D/g, ""));
  let diff = target - current;
  const key = diff > 0 ? "ArrowRight" : "ArrowLeft";
  diff = Math.abs(diff);
  for (let i = 0; i < Math.floor(diff / 10); i++) await page.keyboard.press(`Shift+${key}`);
  for (let i = 0; i < diff % 10; i++) await page.keyboard.press(key);
  await page.keyboard.press("Enter");
}

async function playRound(page: Page) {
  for (let n = 1; n <= 10; n++) {
    await expect(page.getByTestId("problem-number")).toHaveText(`문제 ${n}/10`);
    if (await page.getByTestId("estimate-value").count()) await playEstimate(page);
    else await playDraw(page);
    await expect(page.getByTestId("problem-result")).toBeVisible();
    await expect(page.getByTestId("problem-feedback")).toBeVisible();
  }
}

test("별명 입력부터 인턴 라운드, 승진, 랭킹, 재도전까지 한 바퀴를 돈다", async ({ page }) => {
  test.setTimeout(120_000); // 눈대중 5문제는 문제당 최대 11.5초 걸린다
  await page.goto("/");
  await page.getByLabel("별명").fill("태광");
  await page.getByRole("button", { name: "시작" }).click();

  await expect(page.getByTestId("current-nickname")).toHaveText("태광");
  await page.getByRole("button", { name: "스테이지 도전" }).click();
  await expect(page.getByTestId("stage-card-2")).toContainText("사원 승진 조건: 인턴 스테이지 600점");
  await page.getByTestId("stage-card-1").getByRole("button", { name: "도전" }).click();

  await playRound(page);

  await expect(page.getByTestId("round-verdict")).toBeVisible({ timeout: 5000 });
  await expect(page.getByTestId("result-row")).toHaveCount(10);
  await expect(page.getByTestId("round-comment")).toBeVisible();
  await expect(page.getByTestId("round-verdict")).toHaveText("통과");
  await expect(page.getByTestId("promotion")).toContainText("사원 승진");
  await expect(page.getByTestId("best-record")).toContainText("최고 기록 갱신");
  await expect(page.getByTestId("current-rank")).toHaveText("현재 랭킹 1위");

  // 랭킹: 내 행이 강조된다
  await page.getByRole("button", { name: "랭킹 보기" }).click();
  await expect(page.getByTestId("rank-row")).toHaveCount(1);
  await expect(page.getByTestId("rank-row")).toHaveAttribute("data-highlight", "true");

  // 새로고침 뒤에도 별명 버튼과 기록이 이어진다
  await page.reload();
  await page.getByRole("button", { name: "태광" }).click();
  await expect(page.getByTestId("current-nickname")).toHaveText("태광");
  await expect(page.getByTestId("rank-badge").first()).toHaveText("사원");
  await page.getByRole("button", { name: "스테이지 도전" }).click();
  await expect(page.getByTestId("stage-card-2").getByRole("button", { name: "도전" })).toBeVisible();
  await expect(page.getByTestId("stage-card-1")).toContainText("통과");
});

test("별명 규칙을 어기면 시작할 수 없고 이유가 보인다", async ({ page }) => {
  await page.goto("/");
  const start = page.getByRole("button", { name: "시작" });
  await page.getByLabel("별명").fill("가");
  await expect(start).toBeDisabled();
  await expect(page.getByText("별명은 2–10자로 입력해 주세요.")).toBeVisible();
  await page.getByLabel("별명").fill("가 나");
  await expect(start).toBeDisabled();
  await expect(page.getByText("별명에는 공백을 쓸 수 없습니다.")).toBeVisible();
  await page.getByLabel("별명").fill("가나");
  await expect(start).toBeEnabled();
});

test("창이 1280×720보다 작으면 화면을 키워 달라는 안내가 보인다", async ({ page }) => {
  await page.goto("/");
  await page.setViewportSize({ width: 1000, height: 600 });
  await expect(page.getByText("화면을 키워 주세요")).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(page.getByText("화면을 키워 주세요")).toBeHidden();
});
