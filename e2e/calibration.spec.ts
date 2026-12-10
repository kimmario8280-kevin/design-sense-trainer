import { expect, test } from "@playwright/test";

// 실제 크기 캔버스(1mm ≈ 3.9px, 가로 약 1170px)가 들어가도록 큰 창을 쓴다.
test.use({ viewport: { width: 1920, height: 1200 } });

async function enter(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.getByLabel("별명").fill("보정");
  await page.getByRole("button", { name: "시작" }).click();
  await expect(page.getByTestId("current-nickname")).toHaveText("보정");
}

test("자로 맞춰 화면 보정을 저장하고 해제할 수 있다", async ({ page }) => {
  await enter(page);
  await page.getByTestId("open-calibration").click();

  // 기본값(96dpi 가정, 막대 378px)에서 10px 늘리면 1mm = 3.88px
  await expect(page.getByTestId("calibration-value")).toContainText("3.78");
  for (let i = 0; i < 10; i++) await page.getByRole("button", { name: "1px 늘리기" }).click();
  await expect(page.getByTestId("calibration-value")).toContainText("3.88");
  await expect(page.getByTestId("calibration-ruler")).toHaveCSS("width", "388px");
  await page.getByRole("button", { name: "적용" }).click();

  await expect(page.getByTestId("open-calibration")).toContainText("적용 중");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("design-sense-trainer:calibration:v1")!));
  expect(saved.pxPerMm).toBeCloseTo(3.88, 2);

  // 새로고침 뒤에도 유지된다
  await page.reload();
  await page.getByRole("button", { name: "보정" }).click();
  await expect(page.getByTestId("open-calibration")).toContainText("적용 중");

  // 해제하면 보정 없음으로 돌아간다
  await page.getByTestId("open-calibration").click();
  await page.getByRole("button", { name: "보정 해제" }).click();
  await expect(page.getByTestId("open-calibration")).not.toContainText("적용 중");
  expect(await page.evaluate(() => localStorage.getItem("design-sense-trainer:calibration:v1"))).toBeNull();
});

test("보정하면 라운드의 도면이 실제 크기로 그려진다", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("design-sense-trainer:calibration:v1", JSON.stringify({ pxPerMm: 3.9, dpr: window.devicePixelRatio || 1 }));
  });
  await enter(page);
  await page.getByRole("button", { name: "스테이지 도전" }).click();
  await page.getByTestId("stage-card-1").getByRole("button", { name: "도전" }).click();

  const canvas = page.getByTestId("board-canvas");
  await expect(canvas).toBeVisible();
  // 테두리 2px를 뺀 안쪽 너비가 300mm × 3.9px
  const box = (await canvas.boundingBox())!;
  expect(Math.abs(box.width - 300 * 3.9)).toBeLessThan(3);
  await expect(page.getByTestId("canvas-scale")).toHaveText("실제 크기 (화면 보정)");
});

test("보정하지 않으면 창에 맞춘 축척이 보인다", async ({ page }) => {
  await enter(page);
  await page.getByRole("button", { name: "스테이지 도전" }).click();
  await page.getByTestId("stage-card-1").getByRole("button", { name: "도전" }).click();
  await expect(page.getByTestId("board-canvas")).toBeVisible();
  // 문제 유형은 무작위라 눈대중이면 축척 숫자를 숨긴다
  const isEstimate = (await page.getByTestId("mode-label").innerText()).includes("눈대중");
  if (isEstimate) await expect(page.getByTestId("canvas-scale")).toHaveCount(0);
  else await expect(page.getByTestId("canvas-scale")).toContainText("축척 1 mm =");
});

test("일시정지하면 시간이 멈추고 화면 상태가 보이며, 계속하기로 이어 간다", async ({ page }) => {
  await enter(page);
  await page.getByRole("button", { name: "스테이지 도전" }).click();
  await page.getByTestId("stage-card-1").getByRole("button", { name: "도전" }).click();
  await expect(page.getByTestId("problem-number")).toHaveText("문제 1/10");
  await page.getByTestId("pause-toggle").click();
  await expect(page.getByTestId("pause-diagnostics")).toContainText("devicePixelRatio");
  // 문제 제한 시간(10초)보다 오래 멈춰 있어도 다음 문제로 넘어가지 않는다.
  await page.waitForTimeout(10500);
  await expect(page.getByTestId("problem-number")).toHaveText("문제 1/10");
  await page.getByTestId("pause-toggle").click();
  await expect(page.getByTestId("pause-panel")).toHaveCount(0);
});
