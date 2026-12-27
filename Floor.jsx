import { useState, useLayoutEffect, useRef } from "react";
import {
  Plus,
  X,
  History,
  RefreshCw,
  Printer,
  Eye,
  ShoppingBag,
  ClipboardList,
} from "lucide-react";
import { gsap } from "gsap";

const defaultTables = Array.from({ length: 8 }, (_, i) => i + 1);
const labels = {
  blank: "Available",
  running: "Running",
  printed: "Bill printed",
  paid: "Paid",
  kot: "KOT · On hold",
  draft: "Draft",
};

export default function Floor({
  extraTables,
  addTable,
  rows,
  history,
  now,
  ready,
  refresh,
  openTable,
  money,
  message,
}) {
  const [filter, setFilter] = useState("");
  const [number, enter] = useState("");
  const list = useRef(null);
  const dialog = useRef(null);
  const [candidate, setCandidate] = useState("");
  const [added, setAdded] = useState(null);
  const configured = new Set([...defaultTables, ...extraTables]);
  const duplicate = configured.has(Number(candidate));
  function startAdding() {
    let next = 9;
    while (next <= 999 && configured.has(next)) next++;
    setCandidate(next <= 999 ? String(next) : "");
    dialog.current.showModal();
  }
  function submitTable(e) {
    e.preventDefault();
    const n = Number(candidate);
    if (duplicate || !Number.isInteger(n) || n < 1 || n > 999) return;
    addTable(n);
    setFilter("");
    setAdded(n);
    dialog.current.close();
  }
  useLayoutEffect(() => {
    if (added)
      list.current
        ?.querySelector('[data-table="' + added + '"]')
        ?.scrollIntoView({ block: "nearest" });
  }, [added]);
  const recent = new Map();
  for (const order of history) {
    if (
      order.tableNumber &&
      now - new Date(order.time) < 300000 &&
      !recent.has(order.tableNumber)
    )
      recent.set(order.tableNumber, order);
  }
  const numbers = [
    ...new Set([...configured, ...rows.keys(), ...recent.keys()]),
  ].sort((a, b) => a - b);
  const status = (n) =>
    rows.get(n)?.status || (recent.has(n) ? "paid" : "blank");
  const visible = numbers.filter((n) => {
    if (filter === "kot") return rows.get(n)?.held;
    if (filter === "blank") return !rows.has(n);
    return !filter || status(n) === filter;
  });
  useLayoutEffect(() => {
    if (!ready || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const ctx = gsap.context(() => {
      gsap.from(".floorCell", {
        y: 6,
        opacity: 0,
        duration: 0.19,
        stagger: 0.006,
        clearProps: "all",
      });
    }, list);
    return () => ctx.revert();
  }, [filter, ready]);
  return (
    <div className="floor">
      <div className="floorBar">
        <h3>{filter === "blank" ? "Select a table" : "Table View"}</h3>
        <button
          className="primary"
          onClick={() => {
            setFilter("blank");
            list.current?.parentElement.scrollTo(0, 0);
          }}
        >
          <Plus />
          New Order
        </button>
        <button
          className="outlineBtn"
          aria-pressed={filter === "kot"}
          onClick={() => {
            setFilter(filter === "kot" ? "" : "kot");
          }}
        >
          <ClipboardList />
          Held orders
        </button>
        <button
          className="outlineBtn"
          aria-label="Refresh tables"
          disabled={!ready && !message}
          onClick={refresh}
        >
          <RefreshCw />
        </button>
        <button className="outlineBtn" onClick={() => openTable(null)}>
          <ShoppingBag />
          Take Away
        </button>
      </div>
      <div className="floorBody">
        <div className="floorTools">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (ready) openTable(Number(number));
            }}
          >
            <input
              type="number"
              inputMode="numeric"
              min="1"
              max="999"
              required
              value={number}
              onChange={(e) => enter(e.target.value)}
              placeholder="Table number"
              aria-label="Table number"
            />
            <button className="primary" disabled={!ready}>
              Open table
            </button>
          </form>
          <div className="legend">
            {Object.entries(labels).map(([key, label]) => (
              <button
                key={key}
                aria-pressed={filter === key}
                onClick={() => setFilter(filter === key ? "" : key)}
              >
                <i data-state={key} />
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="floorSelect">
          <h3>Table Number</h3>
          <button
            type="button"
            className="outlineBtn ml-auto"
            onClick={startAdding}
            disabled={!ready || configured.size >= 999}
          >
            <Plus />
            Add Table
          </button>
          {filter && (
            <button onClick={() => setFilter("")}>Show all tables</button>
          )}
        </div>
        <dialog
          ref={dialog}
          className="addTableDialog"
          aria-labelledby="addTitle"
        >
          <form className="box" onSubmit={submitTable}>
            <div className="between">
              <h2 id="addTitle">Add Table</h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => dialog.current.close()}
              >
                <X />
              </button>
            </div>
            <label>
              Table number
              <input
                autoFocus
                required
                type="number"
                min="1"
                max="999"
                step="1"
                inputMode="numeric"
                value={candidate}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setCandidate(e.target.value)}
              />
            </label>
            {duplicate ? (
              <p role="alert">Table {Number(candidate)} already exists.</p>
            ) : (
              <small>
                Save this table on this register, even when it’s empty.
              </small>
            )}
            <button className="primary" disabled={duplicate || !candidate}>
              Save Table
            </button>
          </form>
        </dialog>
        <div ref={list}>
          {added && (
            <div className="between mb-3 text-sky-700" role="status">
              Table {added} added
              <button aria-label="Dismiss" onClick={() => setAdded(null)}>
                <X />
              </button>
            </div>
          )}
          {message && <p>{message}</p>}
          {!ready && !message && "Loading tables…"}
          {ready && !visible.length && "No matching tables."}
          {ready && (
            <div className="floorGrid">
              {visible.map((n) => {
                const row = rows.get(n),
                  key = status(n);
                return (
                  <div key={n} data-table={n} className="floorCell">
                    <button
                      className="floorTile"
                      data-state={key}
                      aria-label={"Table " + n + " " + labels[key]}
                      onClick={() =>
                        openTable(n, row && !row.draft ? "bill" : "order")
                      }
                    >
                      Table {n}
                      {row && (
                        <small>
                          {row.draft ? "Draft" : money(row.balance)}
                        </small>
                      )}
                      {key === "paid" && <small>Paid · Available</small>}
                    </button>
                    {row && !row.draft && (
                      <div className="floorActions">
                        <button
                          title={"Bill for Table " + n}
                          onClick={() => openTable(n, "print")}
                        >
                          <Printer />
                        </button>

                        <button
                          title={"View order for Table " + n}
                          onClick={() => openTable(n, "order")}
                        >
                          <Eye />
                        </button>
                      </div>
                    )}
                    {key === "paid" && (
                      <div className="floorActions">
                        <button
                          title={"Receipt for Table " + n}
                          onClick={() => openTable(n, "paid", recent.get(n))}
                        >
                          <History />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
