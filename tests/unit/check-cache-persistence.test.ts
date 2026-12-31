import { expect, it, vi } from "vitest";

const { repository } = vi.hoisted(() => ({
  repository: { getCache: vi.fn(), saveCheck: vi.fn() },
}));
vi.mock("@/lib/store/repository", () => ({ repository }));
import { runVerificationPipeline } from "@/lib/pipeline";

it("creates a separate check and evidence records for a cached result", async () => {
  const date = new Date();
  repository.getCache.mockResolvedValue({
    id: "previous", userId: "previous-user", sessionId: null,
    rawInput: "old", createdAt: date,
    evidenceItems: [{ id: "old-evidence", checkId: "previous", createdAt: date }],
  });
  repository.saveCheck.mockResolvedValue(undefined);
  const result = await runVerificationPipeline({
    rawInput: "The city council approved the new library budget.",
    userId: "current-user",
  });
  expect(result.isCached).toBe(true);
  expect(result.check.id).not.toBe("previous");
  expect(result.check.userId).toBe("current-user");
  expect(result.check.evidenceItems[0].checkId).toBe(result.check.id);
  expect(result.check.evidenceItems[0].id).not.toBe("old-evidence");
  expect(repository.saveCheck).toHaveBeenCalledWith(result.check);
});
