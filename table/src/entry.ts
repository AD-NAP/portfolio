// The portfolio's way in: window.SgTable.mount(root) puts the table's markup into root (once) and builds the table.
import { mount, type Table } from "./artifact/live/main";
// @ts-expect-error: a virtual module made by tools/build-table.mjs from live.src.html
import MARKUP from "table:markup";

const api = {
  mount(root: HTMLElement): Table {
    if (!root.querySelector("#table")) root.insertAdjacentHTML("afterbegin", MARKUP as string);
    return mount(root);
  },
};
(window as unknown as { SgTable: typeof api }).SgTable = api;
