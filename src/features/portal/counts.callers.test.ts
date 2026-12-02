import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock } = vi.hoisted(() => {
  const empty = () => vi.fn().mockResolvedValue([]);
  return {
    prismaMock: {
      class: { findMany: empty() },
      module: { findMany: empty() },
      classMember: { findMany: empty() },
      attempt: { findMany: empty() },
    },
  };
});

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { activeModuleWhere } from "./counts";
import { getOverviewData } from "./overview";
import { getReportData } from "@/features/reports/queries";

describe("live portal callers use the shared 'modul aktif' definition", () => {
  beforeEach(() => vi.clearAllMocks());

  it("overview", async () => {
    await getOverviewData("t1", false, { period: "semua" });
    expect(prismaMock.module.findMany.mock.calls[0]![0].where).toEqual(activeModuleWhere("t1", false));
  });

  it("reports (admin sees all published)", async () => {
    await getReportData("a1", true);
    expect(prismaMock.module.findMany.mock.calls[0]![0].where).toEqual(activeModuleWhere("a1", true));
  });
});
