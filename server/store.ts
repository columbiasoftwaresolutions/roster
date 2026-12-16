import { DatabaseSync } from "node:sqlite";
import { Workspace } from "./workspace.ts";
export type { Command } from "./workspace.ts";

export class Store extends Workspace<DatabaseSync> {
  constructor(file: string) {
    super(new DatabaseSync(file));
  }
}
