// Node's own database, which the installed types don't know yet.
declare module "node:sqlite" {
  export type SQLInputValue = null | number | bigint | string | Uint8Array;
  export class DatabaseSync {
    constructor(path: string);
    exec(sql: string): void;
    prepare(sql: string): { all(...values: SQLInputValue[]): unknown[]; get(...values: SQLInputValue[]): unknown };
  }
}
