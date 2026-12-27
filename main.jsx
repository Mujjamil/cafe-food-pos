import Floor from "./Floor";
import React, { useState as state, useEffect, useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import { gsap } from "gsap";
import {
  PanelLeft,
  LayoutDashboard,
  ShoppingCart,
  ReceiptText,
  Table2,
  Layers,
  CalendarDays,
  Wallet,
  CreditCard,
  ChartColumn,
  Package,
  Tags,
  History,
  CircleHelp,
  Settings,
  LogOut,
  ChevronDown,
  Search,
  Bell,
  Printer,
  MoveDiagonal,
  Plus,
  Minus,
  SquarePen,
  Trash2,
  X,
  ArrowRight,
  Menu,
  CheckCircle,
  Clock,
  ShoppingBag,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";

const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key } =
  import.meta.env;
const db = url && key ? createClient(url, key) : null;
const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});
const money = (paise) => inr.format(paise / 100);
const largeExtra = 3000;
const cats = ["All", "Coffee", "Non-Coffee", "Pastry", "Food"];
// Product positions are stored in tickets. Append new products without reordering.
const products = [
  ["Coffee Latte", "Coffee", 180],
  ["Croissant", "Pastry", 150],
  ["Americano", "Coffee", 120],
  ["Canelé Original", "Pastry", 140],
  ["Dark Choco", "Non-Coffee", 190],
  ["Matcha Latte", "Non-Coffee", 220],
  ["Pistachio Frappe", "Non-Coffee", 250],
  ["Macchiato", "Coffee", 170],
  ["Cheesecake", "Food", 240],
  ["Veg Burger", "Food", 169],
  ["Margherita Pizza", "Food", 299],
  ["Grilled Sandwich", "Food", 159],
  ["French Fries", "Food", 119],
  ["Pink Sauce Pasta", "Food", 249],
  ["Garlic Bread", "Food", 149],
  ["Paneer Wrap", "Food", 199],
  ["Belgian Waffle", "Food", 219],
  ["Brownie Sundae", "Food", 189],
].map(([name, cat, rupees], i) => ({ name, cat, i, price: rupees * 100 }));
const groups = [
  [
    "Main Menu",
    ["Overview", LayoutDashboard],
    ["Orders", ShoppingCart],
    ["Order History", ReceiptText],
    ["Table & Floor", Table2],
    ["Manage Items", Layers],
    ["Reservations", CalendarDays],
  ],
  [
    "Finance",
    ["Payment Settings", CreditCard],
    ["Cash Flow", Wallet],
    ["Reports", ChartColumn],
  ],
  [
    "Management",
    ["Suppliers", Package],
    ["Promotions", Tags],
    ["Activity Log", History],
  ],
];
const item = (i) => ({
  i,
  size: "Regular",
  note: ["Food", "Pastry"].includes(products[i].cat)
    ? "Standard"
    : "Normal ice",
  qty: 1,
});
const seed = [
  { ...item(2), note: "Less ice" },
  { ...item(0), size: "Medium", note: "Less sugar", qty: 2 },
  { ...item(1), size: "Large", note: "Hot" },
];
function stored(k, initial) {
  const [v, set] = state(
    () => JSON.parse(localStorage.getItem(k) ?? "null") ?? initial,
  );
  useEffect(() => localStorage.setItem(k, JSON.stringify(v)), [v, k]);
  return [v, set];
}
function Photo({ i }) {
  const cell = i % 9;
  return (
    <div
      className={i >= 9 ? "photo foodPhoto" : "photo"}
      style={{
        backgroundImage: i >= 9 ? "url(/food.png)" : undefined,
        backgroundPosition:
          (cell % 3) * 50 + "% " + Math.floor(cell / 3) * 50 + "%",
      }}
    />
  );
}
function Step({ qty, set }) {
  return (
    <div className="flex items-center gap-2">
      <button aria-label="Decrease quantity" onClick={() => set(qty - 1)}>
        <Minus />
      </button>
      {qty}
      <button aria-label="Increase quantity" onClick={() => set(qty + 1)}>
        <Plus />
      </button>
    </div>
  );
}
function Brand() {
  return (
    <div className="wordmark">
      <img src="/tave.svg" width="34" height="34" alt="" />
      Tave
    </div>
  );
}
function App() {
  const [session, login] = state(null),
    [err, error] = state("");
  useEffect(() => {
    if (db) {
      const { data } = db.auth.onAuthStateChange((_, s) => login(s));
      return () => data.subscription.unsubscribe();
    }
  }, []);
  if (db && !session)
    return (
      <form
        className="box mx-auto mt-24"
        onSubmit={async (e) => {
          e.preventDefault();
          let { error: e1 } = await db.auth.signInWithPassword(
            Object.fromEntries(new FormData(e.target)),
          );
          error(e1?.message);
        }}
      >
        <Brand />
        <h2>Staff sign in</h2>
        <input name="email" type="email" placeholder="Email" required />
        <input
          name="password"
          type="password"
          placeholder="Password"
          required
        />
        {err}
        <button className="primary">Sign in</button>
      </form>
    );
  return <POS key={session?.user.id} user={session?.user} />;
}
function POS({ user }) {
  const save = (k, v) => stored((user?.id || "demo") + k, v);
  const [takeaway, setTakeaway] = save("cart", db ? [] : seed),
    [customer, setCustomer] = save("name", db ? "" : "Daffa"),
    [table, setTable] = save("activeTable:INR", null),
    [extraTables, setExtraTables] = save("extraTables", []),
    [saved, setSaved] = save("tables:INR", {}),
    [drafts, setDrafts] = save("tableDrafts:INR", {}),
    [takePromo, setTakePromo] = save("takePromo:INR", {}),
    [method, pay] = save("method", "Card"),
    [rate, tax] = save("rate", 12),
    [storedMenu, update] = save("products:INR", products),
    [orders, history] = save("orders:INR", []),
    [staff, rename] = save("staff", user?.email.split("@")[0] || "Darren Lee");
  const menu = products.map((p) => storedMenu[p.i] ?? p);
  const [cat, filter] = state("All"),
    [q, search] = state(""),
    [modal, open] = state(""),
    [edit, set] = state(null),
    [side, toggle] = state(false),
    [mobile, view] = state(false),
    [closed, fold] = state([]),
    [msg, warn] = state(""),
    [busy, wait] = state(false),
    [now, tick] = state(new Date()),
    [receipt, show] = state(null);

  const [ready, setReady] = state(!db);
  const mode = table ? "Dine-in" : "Takeaway";
  const current = drafts[table] || saved[table] || {};
  const cart = table ? current.cart || [] : takeaway;
  const name = table ? current.name || "" : customer;
  const { code = "", discount = false } = table ? current : takePromo;
  const dirty = table && !!drafts[table];
  const { kots = [], deposits = [] } = current;
  const held = kots.length > 0;
  const pending = cart.filter((x) => !x.sent);

  const [kotIndex, selectKot] = state(0);
  const kot = kots[kotIndex];
  const [amount, enterAmount] = state("");
  const taxRate = current.taxRate ?? rate;
  function updateDraft(patch) {
    setDrafts((all) => ({
      ...all,
      [table]: {
        ...(all[table] ||
          saved[table] || { cart: [], name: "", version: null }),
        ...patch,
      },
    }));
  }
  function setCart(cart) {
    if (table && !cart.length && !saved[table]) forgetDraft(table);
    else if (table) updateDraft({ cart });
    else setTakeaway(cart);
  }
  function setName(name) {
    if (table) updateDraft({ name });
    else setCustomer(name);
  }
  function promo(patch) {
    if (table) updateDraft(patch);
    else setTakePromo((old) => ({ ...old, ...patch }));
  }
  const voucher = (code) => promo({ code });
  const apply = (discount) => promo({ discount });
  const [records, record] = save("records", {});
  const foodFirst =
    cat === "Food" ? [...menu.slice(9), ...menu.slice(0, 9)] : menu;
  const list = foodFirst.filter(
    (p) =>
      (cat === "All" || cat === p.cat) &&
      p.name.toLowerCase().includes(q.toLowerCase()),
  );
  const price = (x) =>
    x.unit ?? menu[x.i].price + (x.size === "Large" ? largeExtra : 0);
  function bill({ cart, discount, deposits = [], taxRate = rate }) {
    const sub = cart.reduce((s, x) => s + price(x) * x.qty, 0);
    const off = discount ? Math.round(sub * 0.1) : 0;
    const vat = Math.round(((sub - off) * taxRate) / 100);
    const total = sub - off + vat;
    const paid = deposits.reduce((s, p) => s + p.amount, 0);
    const count = cart.reduce((s, x) => s + x.qty, 0);
    return { sub, off, vat, total, paid, balance: total - paid, count };
  }
  const { sub, off, vat, total, paid, balance, count } = bill({
    cart,
    discount,
    deposits,
    taxRate,
  });
  const [floor, setFloor] = state(true);
  const [printed, markPrinted] = save("printed:INR", {});
  const rows = new Map();
  for (const [key, order] of Object.entries({ ...saved, ...drafts })) {
    const n = Number(key),
      held = !!order.kots?.length,
      draft = !!drafts[n];
    const status = draft
      ? "draft"
      : printed[n] === order.version && order.version
        ? "printed"
        : held
          ? "kot"
          : "running";
    rows.set(n, { ...bill(order), held, draft, status });
  }
  function openTable(n, action = "order", receipt) {
    if (action === "paid") {
      show(receipt);
      go("Receipt");
      return;
    }
    if (action === "order") {
      chooseTable(n);
      return;
    }
    setTable(n);
    go(action === "print" ? "Guest bill" : "Table details");
  }
  const tableStatus = rows.get(table)?.status || "blank";
  const received =
    amount === ""
      ? balance
      : /^\d*(?:\.\d{1,2})?$/.test(amount)
        ? Math.round(Number(amount) * 100)
        : 0;
  const id = "TA" + (206 + orders.length);
  useEffect(() => {
    let timer = setInterval(() => tick(new Date()), 10000);
    let cancelled = false;
    if (db && !busy)
      db.from("orders")
        .select("ticket")
        .eq("ticket->>currency", "INR")
        .order("created_at", { ascending: false })
        .then(({ data, error }) =>
          cancelled
            ? undefined
            : error
              ? warn(error.message)
              : history(data.map((o) => o.ticket)),
        );
    function esc(e) {
      if (e.key === "Escape" && !busy) {
        open("");
        toggle(false);
      }
    }
    document.addEventListener("keydown", esc);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("keydown", esc);
    };
  }, [busy]);
  useLayoutEffect(() => {
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    const ctx = gsap.context(() => {
      if (modal) gsap.from(".box", { y: 12, opacity: 0, duration: 0.22 });
      else
        gsap.from(".product", {
          opacity: 0,
          y: 10,
          stagger: 0.028,
          duration: 0.32,
          clearProps: "all",
        });
    });
    return () => ctx.revert();
  }, [cat, modal]);
  async function refreshTables() {
    if (!db) return;
    setReady(false);
    const { data, error } = await db.from("table_orders").select("*");
    if (error) {
      warn(error.message);
      return;
    }
    setSaved(
      Object.fromEntries(
        data.map((row) => [
          row.table_no,
          { ...row.details, version: row.version },
        ]),
      ),
    );
    setReady(true);
  }
  useEffect(() => {
    refreshTables();
  }, []);
  function chooseTable(n) {
    filter("All");
    search("");
    setFloor(false);
    toggle(false);
    setTable(n);
    go("");
    view(!!(drafts[n] || saved[n]));
  }
  function forgetDraft(n) {
    setDrafts((all) => {
      const copy = { ...all };
      delete copy[n];
      return copy;
    });
  }
  async function commitTable(action, ticket = null, changes = {}) {
    const version = current.version || null;
    let nextVersion = Date.now();
    const details = {
      cart,
      name,
      code,
      discount,
      kots,
      deposits,
      ...(held ? { taxRate } : {}),
      ...changes,
    };
    if (db) {
      const { data, error } = await db.rpc("change_table_order", {
        table_number: table,
        expected_version: version,
        operation: action,
        payload: action === "save" ? details : ticket,
      });
      if (error) {
        wait(false);
        warn(error.message);
        return false;
      }
      nextVersion = data;
    }
    const next = { ...saved };
    if (action === "save") next[table] = { ...details, version: nextVersion };
    else delete next[table];
    setSaved(next);
    forgetDraft(table);
    return true;
  }
  function previewKot(index) {
    selectKot(index);
    go("Kitchen Order Ticket");
  }
  async function hold() {
    if (!table || !ready || busy || !pending.length) return;
    wait(true);
    const slip = {
      id:
        table +
        "-" +
        (kots.length + 1) +
        "-" +
        crypto
          .getRandomValues(new Uint32Array(1))[0]
          .toString(16)
          .padStart(8, "0")
          .toUpperCase(),
      table,
      staff,
      time: new Date().toISOString(),
      lines: pending.map((x) => ({
        name: menu[x.i].name,
        qty: x.qty,
        size: x.size,
        note: x.note,
      })),
    };
    const sent = cart.map((x) =>
      x.sent ? x : { ...x, sent: slip.id, unit: price(x) },
    );
    if (
      await commitTable("save", null, {
        cart: sent,
        kots: [...kots, slip],
        taxRate,
      })
    ) {
      wait(false);
      previewKot(kots.length);
    }
  }
  async function place() {
    if (held && pending.length) return hold();
    wait(true);
    if (await commitTable("save")) {
      wait(false);
      go("Order saved · Table " + table);
    }
  }
  function go(m) {
    if (["Overview", "Table & Floor", "Add table number"].includes(m)) {
      setFloor(true);
      toggle(false);
      view(false);
      warn("");
      open("");
      refreshTables();
      return;
    }
    if (m === "Orders") {
      setFloor(false);
      toggle(false);
      view(false);
      m = "";
    }
    if (m === "Checkout" || m === "Settle Bill") enterAmount("");
    warn("");
    open(m);
    if (innerWidth <= 1000) toggle(false);
  }
  function add(x) {
    const at = cart.findIndex(
      (y) => !y.sent && y.i === x.i && y.size === x.size && y.note === x.note,
    );
    setCart(
      at < 0
        ? [...cart, x]
        : cart.map((y, j) => (j === at ? { ...y, qty: y.qty + x.qty } : y)),
    );
    if (!matchMedia("(prefers-reduced-motion:reduce)").matches)
      gsap.fromTo(
        ".total",
        { scale: 1.1 },
        { scale: 1, duration: 0.35, overwrite: true },
      );
  }
  function change(j, x) {
    setCart(cart.map((y, k) => (j === k ? x : y)).filter((y) => y.qty > 0));
  }
  function customize(x, j) {
    set({ ...x, j });
    go(menu[x.i].name);
  }
  async function clear() {
    if (held) return;
    if (table) {
      wait(true);
      if (saved[table] && !(await commitTable("cancel"))) return;
      forgetDraft(table);
      setTable(null);
      wait(false);
    } else {
      setTakeaway([]);
      setCustomer("");
      setTakePromo({});
    }
    go("");
  }
  async function checkout() {
    if (
      busy ||
      (held &&
        (dirty ||
          (received <= 0 && balance !== 0) ||
          received > balance ||
          !Number.isSafeInteger(received)))
    )
      return;
    wait(true);
    const paymentsMade = [
      ...deposits,
      { amount: received, method, time: new Date().toISOString(), staff },
    ];
    if (held && received < balance) {
      if (await commitTable("save", null, { deposits: paymentsMade })) {
        wait(false);
        go("Partial payment recorded");
      }
      return;
    }
    const ticket = {
      currency: "INR",
      id: db ? "TA" + crypto.randomUUID().slice(0, 8) : id,
      name,
      mode: table ? "Table " + table : mode,
      tableNumber: table,
      kots,
      payments: paymentsMade,
      method: [...new Set(paymentsMade.map((p) => p.method))].join(" + "),
      staff,
      total,
      vat,
      off,
      time: new Date().toISOString(),
      lines: cart.map((x) => ({
        ...x,
        name: menu[x.i].name,
        amount: price(x) * x.qty,
      })),
    };
    if (table) {
      if (!(await commitTable("pay", ticket))) return;
      setTable(null);
    } else if (db) {
      const { error } = await db.from("orders").insert({ ticket });
      if (error) {
        warn(error.message);
        wait(false);
        return;
      }
    }
    history([ticket, ...orders]);
    show(ticket);
    if (!table) clear();
    wait(false);
    view(false);
    go(modal === "Settle Bill" ? "Order History" : "Payment recorded");
  }
  function nav(label, Icon) {
    return (
      <button
        key={label}
        className={label === (floor ? "Overview" : "Orders") ? "active" : ""}
        onClick={() => {
          if (label === "Orders") {
            go("Orders");
            view(false);
            filter("All");
            search("");
          } else go(label);
        }}
      >
        <Icon />
        {label}
      </button>
    );
  }
  const payments = (
    <select
      aria-label="Payment method"
      value={method}
      onChange={(e) => pay(e.target.value)}
    >
      <option>Card</option>
      <option>Cash</option>
      <option>QR Payment</option>
    </select>
  );
  return (
    <div
      className={
        "app " +
        (floor ? "floorPage " : "") +
        (side ? "switch " : "") +
        (mobile ? "ticket" : "")
      }
    >
      {side && !modal && (
        <button
          className="navShade"
          aria-label="Dismiss navigation"
          onClick={() => toggle(false)}
        />
      )}
      <aside inert={busy || !!modal}>
        <section className="brand">
          <Brand />
          <button
            aria-label="Toggle navigation"
            className="ml-auto"
            onClick={() => toggle(!side)}
          >
            <PanelLeft />
          </button>
        </section>
        <nav>
          {groups.map(([title, ...links]) => (
            <div key={title}>
              <button
                className="heading"
                onClick={() =>
                  fold(
                    closed.includes(title)
                      ? closed.filter((t) => t !== title)
                      : [...closed, title],
                  )
                }
              >
                {title}
                <ChevronDown
                  className={closed.includes(title) ? "-rotate-90" : ""}
                />
              </button>
              {!closed.includes(title) && links.map((a) => nav(...a))}
            </div>
          ))}
          <div className="mt-auto pt-5">
            {nav("Help Center", CircleHelp)}
            {nav("Settings", Settings)}
            {nav("Log out", LogOut)}
          </div>
        </nav>
        <button className="profile" onClick={() => go("Settings")}>
          <span>{staff.slice(0, 1).toUpperCase()}</span>
          <div>
            {staff}
            <small>Cashier</small>
          </div>
          <ChevronDown className="ml-auto" />
        </button>
      </aside>
      <div className="workspace" inert={busy || !!modal}>
        <header>
          <button
            className="burger"
            aria-label="Open navigation"
            onClick={() => toggle(!side)}
          >
            <Menu />
          </button>
          <Brand />
          <h2>{floor ? "Overview" : "Orders"}</h2>
          <span className="ml-auto flex items-center gap-2 text-gray-500 text-sm">
            <Clock />
            {now.toLocaleString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}{" "}
            <b>·</b>{" "}
            {now.toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
          <button title="Notifications" onClick={() => go("Notifications")}>
            <Bell />
          </button>
          <button title="Receipts" onClick={() => go("Order History")}>
            <ReceiptText />
          </button>
        </header>
        {floor ? (
          <Floor
            extraTables={extraTables}
            addTable={(n) => setExtraTables((old) => [...new Set([...old, n])])}
            rows={rows}
            history={orders}
            now={now}
            ready={ready}
            refresh={() => {
              warn("");
              refreshTables();
            }}
            openTable={openTable}
            money={money}
            message={msg}
          />
        ) : (
          <>
            <section className="toolbar">
              {cats.map((c) => (
                <button
                  key={c}
                  className={cat === c ? "chosen" : ""}
                  onClick={() => filter(c)}
                >
                  {c}
                </button>
              ))}
              <label className="ml-auto">
                <Search />
                <input
                  placeholder="Search"
                  type="search"
                  value={q}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
            </section>
            <main>
              <div className="catalog" key={cat}>
                <div className="gridmenu">
                  {list.map(({ i, name, cat, price }) => (
                    <article
                      key={i}
                      className={"product p" + i}
                      onClick={() => customize(item(i))}
                    >
                      <Photo i={i} />
                      <div className="between">
                        <small>{cat}</small>
                        <button aria-label={"Customize " + name}>
                          <MoveDiagonal />
                        </button>
                      </div>
                      <div className="between bottom">
                        <div>
                          <h3>{name}</h3>
                          {money(price)}
                        </div>
                        <button
                          aria-label={"Add " + name}
                          onClick={(e) => {
                            e.stopPropagation();
                            add(item(i));
                          }}
                        >
                          <Plus />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
                {!list.length && <p>No matching items</p>}
              </div>
              <button className="primary cartBtn" onClick={() => view(true)}>
                <ShoppingBag />
                {table ? "Table " + table : "View order"} ({count}) ·{" "}
                {money(balance)}
              </button>
              <section className="order">
                <div className="between title">
                  <h2>
                    Order Detail <small>#{id}</small>
                  </h2>
                  <button
                    title={
                      dirty && saved[table]
                        ? "Discard changes"
                        : held
                          ? "Held until fully paid"
                          : "Clear order"
                    }
                    disabled={busy || (held && !dirty)}
                    onClick={() =>
                      go(
                        dirty && saved[table]
                          ? "Discard changes"
                          : "Clear order",
                      )
                    }
                  >
                    <Trash2 />
                  </button>
                  <button
                    className="back"
                    aria-label="Return to menu"
                    onClick={() => view(false)}
                  >
                    {table ? "Menu" : <X />}
                  </button>
                </div>
                <div className="customer">
                  <div className="tabs">
                    {["Dine-in", "Takeaway"].map((t) => (
                      <button
                        key={t}
                        className={mode === t ? "on" : ""}
                        onClick={() =>
                          t === "Dine-in"
                            ? go("Add table number")
                            : chooseTable(null)
                        }
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <h4>Customer name</h4>
                  <div className="flex gap-2">
                    <input
                      value={name}
                      aria-label="Customer name"
                      placeholder="Guest"
                      onChange={(e) => setName(e.target.value)}
                    />
                    {mode === "Dine-in" && (
                      <button
                        className="outlineBtn whitespace-nowrap text-sky-700"
                        onClick={() => go("Table & Floor")}
                      >
                        Table {table} <ChevronDown />
                      </button>
                    )}
                  </div>
                </div>
                <div className="lines">
                  <div className="between">
                    <h4>Detail item</h4>
                    {table && (
                      <small className="orderState" data-state={tableStatus}>
                        {
                          {
                            kot: "On hold",
                            printed: "Bill printed",
                            draft: "Draft",
                            running: "Running",
                            blank: "New order",
                          }[tableStatus]
                        }
                      </small>
                    )}
                  </div>
                  {cart.map((x, j) => (
                    <div key={j} className="line">
                      <Photo i={x.i} />
                      <div className="grow">
                        <button
                          disabled={!!x.sent}
                          onClick={() => customize(x, j)}
                        >
                          {menu[x.i].name}
                          {x.sent ? <CheckCircle /> : <SquarePen />}
                        </button>
                        <small>
                          {x.size}　{x.note}
                        </small>
                        <strong>{money(price(x))}</strong>
                      </div>
                      {x.sent ? (
                        <div className="flex items-center gap-2">
                          <small>Sent × {x.qty}</small>
                          <button
                            aria-label={"Add another " + menu[x.i].name}
                            onClick={() =>
                              add({
                                i: x.i,
                                size: x.size,
                                note: x.note,
                                qty: 1,
                              })
                            }
                          >
                            <Plus />
                          </button>
                        </div>
                      ) : (
                        <Step
                          qty={x.qty}
                          set={(qty) => change(j, { ...x, qty })}
                        />
                      )}
                    </div>
                  ))}
                  {!count && (
                    <small>Select a menu item to start an order.</small>
                  )}
                </div>
                <div className="paymentFields">
                  <h4>Payment detail</h4>
                  <label>
                    <CreditCard />
                    {payments}
                  </label>
                  <div className="flex gap-2 mt-2">
                    <input
                      value={code}
                      disabled={discount || paid > 0}
                      onChange={(e) => {
                        voucher(e.target.value);
                        warn("");
                      }}
                      placeholder="Voucher Code"
                    />
                    <button
                      className="outlineBtn"
                      disabled={paid > 0}
                      onClick={() => {
                        if (discount) {
                          apply(false);
                          voucher("");
                        } else if (code.trim().toUpperCase() === "TAVE10")
                          apply(true);
                        else warn("Invalid voucher code");
                      }}
                    >
                      {discount ? "Remove" : "Apply"}
                    </button>
                  </div>
                  {msg && !modal && <p>{msg}</p>}
                  <div className="summary">
                    <div>
                      Subtotal ({count} {count === 1 ? "item" : "items"})
                      <strong>{money(sub)}</strong>
                    </div>
                    <div>
                      Tax {taxRate}%<strong>{money(vat)}</strong>
                    </div>
                    <div>
                      Discount<strong>{money(off)}</strong>
                    </div>
                  </div>
                  {paid > 0 && (
                    <div className="between text-sm">
                      <span>
                        Paid {money(paid)} of {money(total)}
                      </span>
                    </div>
                  )}
                </div>
                <footer>
                  <div className="between py-3">
                    <h3>{held ? "Balance due" : "Total"}</h3>
                    <h3 className="total">{money(balance)}</h3>
                  </div>
                  <div className="flex gap-2">
                    {table && (
                      <button
                        className="outlineBtn kotBtn"
                        disabled={!ready || busy || !count}
                        onClick={() =>
                          held ? previewKot(kots.length - 1) : hold()
                        }
                      >
                        <Printer />
                        {held ? "View KOT" : "KOT & Hold"}
                      </button>
                    )}
                    <button
                      className="primary min-w-0 flex-1"
                      disabled={!count || busy || !!(table && !ready)}
                      onClick={() => (dirty ? place() : go("Checkout"))}
                    >
                      {busy
                        ? "Saving…"
                        : held
                          ? pending.length
                            ? "KOT & Hold"
                            : dirty
                              ? "Save changes"
                              : "Checkout"
                          : table
                            ? dirty
                              ? (saved[table]
                                  ? "Update Table "
                                  : "Place Order · Table ") + table
                              : "Checkout · Table " + table
                            : "Place Order"}{" "}
                      <ArrowRight />
                    </button>
                  </div>
                </footer>
              </section>
            </main>
          </>
        )}
      </div>
      {modal && (
        <div className="overlay" onClick={() => !busy && go("")}>
          <section
            role="dialog"
            aria-label={modal}
            className={modal === "Order History" ? "box ledger" : "box"}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="between">
              <h2>{modal}</h2>
              <button
                aria-label="Close dialog"
                disabled={busy}
                onClick={() => go("")}
              >
                <X />
              </button>
            </div>
            {edit && modal === menu[edit.i].name && (
              <>
                <Photo i={edit.i} />
                <h4>Size</h4>
                <div className="tabs">
                  {["Regular", "Medium", "Large"].map((s) => (
                    <button
                      key={s}
                      className={edit.size === s ? "on" : ""}
                      onClick={() => set({ ...edit, size: s })}
                    >
                      {s}
                      {s === "Large" ? " +" + money(largeExtra) : ""}
                    </button>
                  ))}
                </div>
                <h4>Preparation notes</h4>
                <input
                  maxLength={60}
                  value={edit.note}
                  onChange={(e) => set({ ...edit, note: e.target.value })}
                />
                <Step
                  qty={edit.qty}
                  set={(qty) => set({ ...edit, qty: Math.max(1, qty) })}
                />
                <button
                  className="primary"
                  onClick={() => {
                    const { j, ...x } = edit;
                    j == null ? add(x) : change(j, x);
                    go("");
                  }}
                >
                  {edit.j == null ? "Add to order" : "Update item"} ·{" "}
                  {money(price(edit) * edit.qty)}
                </button>
              </>
            )}
            {modal === "Discard changes" && (
              <button
                className="primary"
                onClick={() => {
                  forgetDraft(table);
                  go("");
                }}
              >
                Discard changes to Table {table}
              </button>
            )}
            {modal === "Clear order" && (
              <button
                className="primary"
                disabled={busy || !!(table && !ready)}
                onClick={clear}
              >
                {table ? "Clear Table " + table : "Remove all items"}
              </button>
            )}
            {modal === "Kitchen Order Ticket" && kot && (
              <>
                <div className="kitchen">
                  <h2>
                    Table {kot.table} · KOT #{kot.id}
                  </h2>
                  <div>
                    {new Date(kot.time).toLocaleString("en-IN")} · {kot.staff}
                  </div>
                  {kot.lines.map((line, i) => (
                    <div className="prep" key={i}>
                      <h3>
                        {line.qty} × {line.name}
                      </h3>
                      {line.size} {line.note && " · " + line.note}
                    </div>
                  ))}
                </div>
                <div className="screenOnly grid gap-3">
                  {kots.length > 1 && (
                    <select
                      aria-label="Kitchen ticket"
                      value={kotIndex}
                      onChange={(e) => selectKot(Number(e.target.value))}
                    >
                      {kots.map((k, i) => (
                        <option key={k.id} value={i}>
                          Round {i + 1} · #{k.id}
                        </option>
                      ))}
                    </select>
                  )}
                  <div className="between">
                    <strong>On hold</strong>Balance due {money(balance)}
                  </div>
                  <button className="primary" onClick={() => window.print()}>
                    <Printer />
                    Print KOT
                  </button>
                  <button
                    className="outlineBtn"
                    onClick={() => go("Table & Floor")}
                  >
                    View tables
                  </button>
                </div>
              </>
            )}
            {modal === "Partial payment recorded" && (
              <>
                <h3>Table {table} · On hold</h3>
                Paid {money(paid)} of {money(total)}
                <h2>Balance due {money(balance)}</h2>
                <button className="outlineBtn" onClick={() => go("Overview")}>
                  Overview
                </button>
                <button className="primary" onClick={() => go("Table & Floor")}>
                  View tables
                </button>
              </>
            )}
            {["Table details", "Guest bill"].includes(modal) && (
              <>
                <div className="between">
                  <h2>Table {table}</h2>
                  <strong>{held ? "KOT · On hold" : "Running"}</strong>
                </div>
                {name && <strong>{name}</strong>}
                {cart.map((x, i) => (
                  <div className="between" key={i}>
                    <div>
                      {x.qty} × {menu[x.i].name}
                      <small>
                        {x.size} · {x.note}
                      </small>
                    </div>
                    {money(price(x) * x.qty)}
                  </div>
                ))}
                <div className="between">
                  Subtotal<strong>{money(sub)}</strong>
                </div>
                {off > 0 && (
                  <div className="between">
                    Discount<strong>{money(off)}</strong>
                  </div>
                )}
                <div className="between">
                  Tax {taxRate}%<strong>{money(vat)}</strong>
                </div>
                <div className="between">
                  Paid<strong>{money(paid)}</strong>
                </div>
                <div className="between">
                  <h3>Balance due</h3>
                  <h2>{money(balance)}</h2>
                </div>
                {modal === "Guest bill" ? (
                  <>
                    <button className="primary" onClick={() => window.print()}>
                      <Printer />
                      Print bill
                    </button>
                    <button
                      className="outlineBtn"
                      onClick={() => {
                        markPrinted({ ...printed, [table]: current.version });
                        go("");
                      }}
                    >
                      Mark bill printed
                    </button>
                  </>
                ) : (
                  <>
                    <div className="flex gap-2">
                      <button
                        className="outlineBtn flex-1"
                        onClick={() => chooseTable(table)}
                      >
                        Edit order
                      </button>
                      <button
                        className="outlineBtn flex-1"
                        onClick={() => go("Guest bill")}
                      >
                        <Printer />
                        Guest bill
                      </button>
                    </div>
                    <button
                      className="primary"
                      onClick={() => go("Settle Bill")}
                    >
                      Settle Bill
                    </button>
                  </>
                )}
              </>
            )}
            {["Checkout", "Settle Bill"].includes(modal) && (
              <>
                <h3>
                  {name || "Guest"} ·{" "}
                  {mode === "Dine-in" ? "Table " + table : mode}
                </h3>
                {cart.map((x, j) => (
                  <div className="between" key={j}>
                    {x.qty} × {menu[x.i].name}
                    <strong>{money(x.qty * price(x))}</strong>
                  </div>
                ))}
                <div className="between">
                  <h3>Bill total</h3>
                  <h3>{money(total)}</h3>
                </div>
                <label>Payment method{payments}</label>
                {held && (
                  <>
                    {deposits.map((p, i) => (
                      <div className="between" key={i}>
                        Paid · {p.method}
                        <strong>{money(p.amount)}</strong>
                      </div>
                    ))}
                    <h3>Balance due {money(balance)}</h3>
                    <label>
                      Payment received (₹)
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        max={balance / 100}
                        placeholder={(balance / 100).toFixed(2)}
                        value={amount}
                        onChange={(e) => enterAmount(e.target.value)}
                      />
                    </label>
                    <small>
                      Leave blank for full payment. A partial payment keeps this
                      table on hold.
                    </small>
                  </>
                )}
                Collect payment separately before confirming.
                {modal === "Settle Bill" && (
                  <button
                    className="outlineBtn"
                    disabled={busy}
                    onClick={() => go("Overview")}
                  >
                    Back to Overview
                  </button>
                )}
                <button
                  disabled={
                    busy ||
                    (held &&
                      ((received <= 0 && balance !== 0) ||
                        received > balance ||
                        dirty))
                  }
                  className="primary"
                  onClick={checkout}
                >
                  {busy
                    ? "Saving…"
                    : modal === "Settle Bill" && received === balance
                      ? "Settle Bill · " + money(balance)
                      : held
                        ? "Confirm " + money(received) + " received"
                        : "Confirm payment received"}
                </button>
              </>
            )}
            {["Payment recorded", "Receipt"].includes(modal) && (
              <>
                <CheckCircle className="text-sky-600" />
                <h3>
                  #{receipt.id} · {receipt.name || "Guest"} · {receipt.mode}
                </h3>
                {new Date(receipt.time).toLocaleString()}
                {receipt.lines.map((x, j) => (
                  <div key={j} className="between">
                    {x.qty} × {x.name} ({x.size})
                    <strong>{money(x.amount)}</strong>
                  </div>
                ))}
                {receipt.payments?.length > 1 &&
                  receipt.payments.map((p, i) => (
                    <div className="between" key={i}>
                      Paid · {p.method}
                      <strong>{money(p.amount)}</strong>
                    </div>
                  ))}
                Tax {money(receipt.vat)} · Discount {money(receipt.off)}
                <h2>
                  {receipt.method} · {money(receipt.total)}
                </h2>
                <button className="primary" onClick={() => window.print()}>
                  <Printer />
                  Print receipt
                </button>
                <button
                  className="outlineBtn"
                  onClick={() => go("Order History")}
                >
                  Order History
                </button>
              </>
            )}
            {[
              "Reports",
              "Cash Flow",
              "Order History",
              "Activity Log",
              "Notifications",
            ].includes(modal) && (
              <>
                {modal === "Order History" && (
                  <button
                    className="outlineBtn justify-self-start"
                    onClick={() => go("Overview")}
                  >
                    <LayoutDashboard />
                    Overview
                  </button>
                )}
                <h3>
                  {orders.length} paid{" "}
                  {orders.length === 1 ? "order" : "orders"} ·{" "}
                  {money(orders.reduce((s, o) => s + o.total, 0))}
                </h3>
                {orders.map((o) => (
                  <button
                    key={o.id}
                    className="between outlineBtn"
                    onClick={() => {
                      show(o);
                      go("Receipt");
                    }}
                  >
                    <span className="text-left">
                      <strong>
                        {o.mode} · #{o.id}
                      </strong>
                      <small>
                        {o.name || "Guest"} · {o.method} · {o.staff}
                      </small>
                      <small>{new Date(o.time).toLocaleString("en-IN")}</small>
                    </span>
                    <span className="text-right">
                      <strong>{money(o.total)}</strong>
                      <small className="text-emerald-700">Paid</small>
                    </span>
                  </button>
                ))}
                {!orders.length && "No payments recorded yet."}
              </>
            )}
            {modal.startsWith("Order saved ·") && (
              <>
                <h3>
                  {count} {count === 1 ? "item" : "items"} · {money(total)}
                </h3>
                <button className="primary" onClick={() => go("Table & Floor")}>
                  View tables
                </button>
                {table && !held && (
                  <button className="outlineBtn" disabled={busy} onClick={hold}>
                    <Printer />
                    KOT & Hold
                  </button>
                )}
                <button
                  className="outlineBtn"
                  disabled={busy}
                  onClick={() => go("Checkout")}
                >
                  Checkout
                </button>
              </>
            )}
            {modal === "Manage Items" &&
              menu.map((p) => (
                <label key={p.i} className="between">
                  {p.name} ₹
                  <input
                    className="max-w-24"
                    type="number"
                    min="0"
                    step=".01"
                    value={p.price / 100}
                    onChange={(e) =>
                      update(
                        menu.map((a) =>
                          a.i === p.i
                            ? {
                                ...a,
                                price: Math.max(
                                  0,
                                  Math.round(e.target.value * 100),
                                ),
                              }
                            : a,
                        ),
                      )
                    }
                  />
                </label>
              ))}
            {["Suppliers", "Reservations"].includes(modal) && (
              <>
                <form
                  className="grid gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    record({
                      ...records,
                      [modal]: [
                        ...(records[modal] || []),
                        Array.from(new FormData(e.target).values()).join(" · "),
                      ],
                    });
                    e.target.reset();
                  }}
                >
                  <input
                    required
                    name="contact"
                    placeholder="Name and contact"
                  />
                  {modal === "Reservations" && (
                    <input type="datetime-local" required name="date" />
                  )}
                  <input
                    name="detail"
                    placeholder={
                      modal === "Reservations"
                        ? "Party size and table"
                        : "Products"
                    }
                  />
                  <button className="primary">Save on this device</button>
                </form>
                {records[modal]?.map((r, i) => (
                  <div key={i} className="between">
                    {r}
                    <button
                      onClick={() =>
                        record({
                          ...records,
                          [modal]: records[modal].filter((_, j) => j !== i),
                        })
                      }
                    >
                      <Trash2 />
                    </button>
                  </div>
                ))}
              </>
            )}
            {modal === "Settings" && (
              <>
                Cashier name
                <input value={staff} onChange={(e) => rename(e.target.value)} />
                {db
                  ? "Supabase connected"
                  : "Demo · Data stored on this device"}
              </>
            )}
            {modal === "Payment Settings" && (
              <>
                Payment method{payments}Tax (%)
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={rate}
                  onChange={(e) =>
                    tax(Math.min(100, Math.max(0, +e.target.value)))
                  }
                />
              </>
            )}
            {modal === "Promotions" && "Use TAVE10 for 10% off before tax."}
            {modal === "Help Center" &&
              "Tap + to add an item or tap its photo to customize it. For dine-in, select a table and place the order. Reopen it in Table & Floor to add items or check out. Collect payment before confirming. Find past receipts in Order History."}
            {modal === "Log out" && (
              <button
                className="primary"
                onClick={() => (db ? db.auth.signOut() : go("Register locked"))}
              >
                {db ? "Sign out" : "Lock demo register"}
              </button>
            )}
            {modal === "Register locked" && (
              <button className="primary" onClick={() => go("")}>
                Resume demo
              </button>
            )}
            {msg && <p>{msg}</p>}
          </section>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
