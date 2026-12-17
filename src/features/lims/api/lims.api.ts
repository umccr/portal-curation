/**
 * LIMS data access. Every page reads LIMS data through these three functions.
 *
 * Today they serve synthetic rows from an in-memory mock (see `mock-db.ts`), filtering, sorting and
 * paging in memory after a short artificial delay. They are shaped like the real API calls
 * (OrcaBus-style `{ results, pagination }` lists), so connecting the warehouse API means replacing
 * this module's internals only; the hooks in `../hooks/useLims.ts` and the pages stay as they are.
 *
 * No MSW or service worker is used on purpose: every portal app shares the `portal.ccgcm.dev`
 * origin, and a worker registered here could intercept the other apps' requests.
 */
import { sleep } from '@/utils/async';
import { LIMS_TABLES, getLimsTable, type LimsRow } from '../data/tables';
import { MOCK_LATENCY_MS, getMockLimsData } from './mock-db';
import { queryLimsRows } from './query';
import {
  LimsNotFoundError,
  type LibraryDetail,
  type ListLimsRowsParams,
  type LimsSummary,
  type PaginatedResponse,
} from './types';

const DAY_MS = 86_400_000;
const RECENT_LOADS_COUNT = 10;

function byLoadDesc(a: LimsRow, b: LimsRow): number {
  return (b.load_datetime ?? '').localeCompare(a.load_datetime ?? '');
}

/** One page of a LIMS table, after search, filters and ordering. */
export async function listLimsRows(
  tableId: string,
  params: ListLimsRowsParams = {}
): Promise<PaginatedResponse<LimsRow>> {
  await sleep(MOCK_LATENCY_MS);
  const table = getLimsTable(tableId);
  if (!table) throw new LimsNotFoundError(`Unknown LIMS table: ${tableId}`);
  return queryLimsRows(getMockLimsData().tables[table.id], table, params);
}

/** A library's rows across every LIMS table, or `null` when no table has it. */
export async function getLibrary(libraryId: string): Promise<LibraryDetail | null> {
  await sleep(MOCK_LATENCY_MS);
  const { tables } = getMockLimsData();
  const wanted = libraryId.trim();

  const perTable = LIMS_TABLES.map((table) => ({
    tableId: table.id,
    rows: tables[table.id].filter((row) => row.library_id === wanted),
  })).filter(({ rows }) => rows.length > 0);

  if (perTable.length === 0) return null;

  const primary = [...tables.lims, ...tables.external_lims]
    .filter((row) => row.library_id === wanted)
    .sort(byLoadDesc);
  const allRows = perTable.flatMap(({ rows }) => rows).sort(byLoadDesc);
  const runs = [...allRows]
    .sort((a, b) => (b.sequencing_run_date ?? '').localeCompare(a.sequencing_run_date ?? ''))
    .map((row) => row.sequencing_run_id)
    .filter((runId): runId is string => runId !== null);

  return {
    libraryId: wanted,
    latest: primary[0] ?? allRows[0],
    sequencingRunIds: [...new Set(runs)],
    tables: perTable,
  };
}

/** Row and library counts per table, recent load activity and the latest loads. */
export async function getLimsSummary(): Promise<LimsSummary> {
  await sleep(MOCK_LATENCY_MS);
  const { now, tables } = getMockLimsData();
  const nowMs = new Date(now).getTime();
  const since = (days: number) => new Date(nowMs - days * DAY_MS).toISOString();

  const librariesLoadedSince = (cutoff: string) => {
    const libraries = new Set<string>();
    for (const table of LIMS_TABLES) {
      for (const row of tables[table.id]) {
        if (row.library_id && row.load_datetime && row.load_datetime >= cutoff) {
          libraries.add(row.library_id);
        }
      }
    }
    return libraries.size;
  };

  return {
    asOf: now,
    tables: LIMS_TABLES.map((table) => {
      const rows = tables[table.id];
      const latestLoad = rows.reduce<string | null>(
        (latest, row) =>
          row.load_datetime && (latest === null || row.load_datetime > latest)
            ? row.load_datetime
            : latest,
        null
      );
      return {
        id: table.id,
        label: table.label,
        mart: table.mart,
        rowCount: rows.length,
        libraryCount: new Set(rows.map((row) => row.library_id)).size,
        latestLoad,
      };
    }),
    librariesLoadedLast7Days: librariesLoadedSince(since(7)),
    librariesLoadedLast30Days: librariesLoadedSince(since(30)),
    recentLoads: [...tables.lims, ...tables.external_lims]
      .sort(byLoadDesc)
      .slice(0, RECENT_LOADS_COUNT),
  };
}
