import { expect, test, type Page } from "@playwright/test";

/** 눈대중 관찰 단계에서 캔버스에 그려진 선의 길이(mm)를 픽셀에서 읽는다. */
async function measureLineMm(page: Page): Promise<number> {
  return page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="board-canvas"]')!;
    const ctx = canvas.getContext("2d")!;
    const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const dpr = canvas.width / canvas.clientWidth;
    let minX = Infinity;
    let maxX = -Infinity;
    const hits: [number, number][] = [];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        if (Math.abs(data[i] - 45) < 14 && Math.abs(data[i + 1] - 212) < 14 && Math.abs(data[i + 2] - 191) < 14) {
          hits.push([x, y]);
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
        }
      }
    }
    const ys = (col: number) => {
      const ys = hits.filter(([x]) => x === col).map(([, y]) => y);
      return ys.reduce((a, b) => a + b, 0) / ys.length;
    };
    const r = 4 * dpr; // 끝점 점의 반지름
    const dx = maxX - minX - 2 * r;
    const dy = ys(maxX) - ys(minX);
    const scale = canvas.clientWidth / 300;
    return Math.hypot(dx, dy) / dpr / scale;
  });
}

async function playDraw(page: Page) {
  const prompt = await page.getByText(/길이 \d+mm 직선을 그리세요/).innerText();
  const target = Number(/(\d+)mm/.exec(prompt)![1]);
  const box = (await page.getByTestId("board-canvas").boundingBox())!;
  const scale = box.width / 300;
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
  const target = Math.round(await measureLineMm(page));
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
  }
}

test("별명 입력부터 인턴 라운드, 승진, 랭킹, 재도전까지 한 바퀴를 돈다", async ({ page }) => {
  test.setTimeout(120_000); // 눈대중 5문제는 문제당 최대 9.5초 걸린다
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
