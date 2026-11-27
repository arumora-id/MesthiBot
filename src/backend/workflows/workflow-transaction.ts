import { withTransaction } from "../database/sqlite-transaction";
import type { MesthiBotDatabase } from "../mesthibot-database";

export function workflowTransaction<T>(database: MesthiBotDatabase, work: () => T): T {
  return withTransaction(database.connection, work);
}
