"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { Customer } from "@/lib/mockData";

type FormState = { company: string; contact: string; email: string; phone: string };
const emptyForm: FormState = { company: "", contact: "", email: "", phone: "" };

const fields = [
  { key: "company" as const, label: "Company Name *", placeholder: "e.g. Sunrise Trading Sdn Bhd" },
  { key: "contact" as const, label: "Contact Person *", placeholder: "e.g. Ahmad Firdaus" },
  { key: "email"   as const, label: "Email *",          placeholder: "e.g. ahmad@company.com" },
  { key: "phone"   as const, label: "Phone",            placeholder: "e.g. +60 12-345 6789" },
];

export default function CustomersPage() {
  const { customers, addCustomer, updateCustomer, deleteCustomer, loading } = useStore();
  const [search, setSearch] = useState("");

  const [showAdd, setShowAdd]   = useState(false);
  const [addForm, setAddForm]   = useState<FormState>(emptyForm);
  const [addBusy, setAddBusy]   = useState(false);

  const [editTarget, setEditTarget] = useState<Customer | null>(null);
  const [editForm, setEditForm]     = useState<FormState>(emptyForm);
  const [editBusy, setEditBusy]     = useState(false);

  const [deleteId, setDeleteId]   = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const filtered = customers.filter(
    (c) =>
      c.company.toLowerCase().includes(search.toLowerCase()) ||
      c.contact.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase())
  );

  async function handleAdd() {
    if (!addForm.company || !addForm.contact || !addForm.email) return;
    setAddBusy(true);
    await addCustomer(addForm);
    setAddBusy(false);
    setAddForm(emptyForm);
    setShowAdd(false);
  }

  function openEdit(c: Customer) {
    setEditTarget(c);
    setEditForm({ company: c.company, contact: c.contact, email: c.email, phone: c.phone });
  }

  async function handleEdit() {
    if (!editTarget || !editForm.company || !editForm.contact || !editForm.email) return;
    setEditBusy(true);
    await updateCustomer(editTarget.id, editForm);
    setEditBusy(false);
    setEditTarget(null);
  }

  async function handleDelete() {
    if (!deleteId) return;
    setDeleteBusy(true);
    await deleteCustomer(deleteId);
    setDeleteBusy(false);
    setDeleteId(null);
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Customers</h1>
          <p className="text-sm text-slate-500 mt-1">{customers.length} total customers</p>
        </div>
        <button
          onClick={() => { setAddForm(emptyForm); setShowAdd(true); }}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium px-4 py-2.5 rounded-lg transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Add Customer
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-5">
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          type="text"
          placeholder="Search by company, contact, or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-[#161b27] border border-[#252d3d] text-slate-200 text-sm rounded-lg pl-9 pr-4 py-2.5 placeholder-slate-500 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-colors"
        />
      </div>

      {/* Table */}
      <div className="bg-[#161b27] border border-[#252d3d] rounded-xl overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-slate-500 text-sm">Loading customers…</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#252d3d]">
                <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Company</th>
                <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Contact Person</th>
                <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Email</th>
                <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Phone</th>
                <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Added</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-500 text-sm">
                    {search ? "No customers match your search." : "No customers yet. Add one above."}
                  </td>
                </tr>
              ) : (
                filtered.map((c, i) => (
                  <tr
                    key={c.id}
                    className={`hover:bg-[#1a2035] transition-colors ${i < filtered.length - 1 ? "border-b border-[#1e2535]" : ""}`}
                  >
                    <td className="px-6 py-4 font-medium text-slate-200">{c.company}</td>
                    <td className="px-6 py-4 text-slate-400">{c.contact}</td>
                    <td className="px-6 py-4 text-slate-400">{c.email}</td>
                    <td className="px-6 py-4 text-slate-400">{c.phone || "—"}</td>
                    <td className="px-6 py-4 text-slate-500 text-xs">{c.createdAt}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3 justify-end">
                        <button onClick={() => openEdit(c)} className="text-xs text-slate-400 hover:text-blue-400 transition-colors font-medium">Edit</button>
                        <button onClick={() => setDeleteId(c.id)} className="text-xs text-slate-600 hover:text-red-400 transition-colors font-medium">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Modal */}
      {showAdd && (
        <Modal title="Add New Customer" onClose={() => !addBusy && setShowAdd(false)}>
          <CustomerForm form={addForm} setForm={setAddForm} />
          <ModalActions
            onCancel={() => setShowAdd(false)}
            onConfirm={handleAdd}
            confirmLabel="Add Customer"
            disabled={!addForm.company || !addForm.contact || !addForm.email}
            busy={addBusy}
          />
        </Modal>
      )}

      {/* Edit Modal */}
      {editTarget && (
        <Modal title="Edit Customer" onClose={() => !editBusy && setEditTarget(null)}>
          <CustomerForm form={editForm} setForm={setEditForm} />
          <ModalActions
            onCancel={() => setEditTarget(null)}
            onConfirm={handleEdit}
            confirmLabel="Save Changes"
            disabled={!editForm.company || !editForm.contact || !editForm.email}
            busy={editBusy}
          />
        </Modal>
      )}

      {/* Delete Confirm */}
      {deleteId && (
        <Modal title="Delete Customer" onClose={() => !deleteBusy && setDeleteId(null)}>
          <p className="text-sm text-slate-400 px-6 pb-2">
            Are you sure you want to delete{" "}
            <span className="text-white font-medium">
              {customers.find((c) => c.id === deleteId)?.company}
            </span>
            ? This cannot be undone.
          </p>
          <ModalActions
            onCancel={() => setDeleteId(null)}
            onConfirm={handleDelete}
            confirmLabel="Delete"
            busy={deleteBusy}
            danger
          />
        </Modal>
      )}
    </div>
  );
}

/* ── Shared sub-components ───────────────────────────────────────────────── */

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-[#161b27] border border-[#252d3d] rounded-xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#252d3d]">
          <h2 className="text-base font-semibold text-white">{title}</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-300 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function CustomerForm({
  form,
  setForm,
}: {
  form: FormState;
  setForm: (f: FormState) => void;
}) {
  return (
    <div className="p-6 space-y-4">
      {fields.map((f) => (
        <div key={f.key}>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">{f.label}</label>
          <input
            type={f.key === "email" ? "email" : "text"}
            placeholder={f.placeholder}
            value={form[f.key]}
            onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
            className="w-full bg-[#0f1117] border border-[#252d3d] text-slate-200 text-sm rounded-lg px-3 py-2.5 placeholder-slate-600 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-colors"
          />
        </div>
      ))}
    </div>
  );
}

function ModalActions({
  onCancel,
  onConfirm,
  confirmLabel,
  disabled = false,
  busy = false,
  danger = false,
}: {
  onCancel: () => void;
  onConfirm: () => void;
  confirmLabel: string;
  disabled?: boolean;
  busy?: boolean;
  danger?: boolean;
}) {
  return (
    <div className="flex gap-3 px-6 pb-6">
      <button
        onClick={onCancel}
        disabled={busy}
        className="flex-1 bg-[#1e2535] hover:bg-[#252d3d] text-slate-300 text-sm font-medium py-2.5 rounded-lg transition-colors disabled:opacity-50"
      >
        Cancel
      </button>
      <button
        onClick={onConfirm}
        disabled={disabled || busy}
        className={`flex-1 text-sm font-medium py-2.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${
          danger
            ? "bg-red-700 hover:bg-red-600 text-white"
            : "bg-blue-600 hover:bg-blue-500 text-white"
        }`}
      >
        {busy && (
          <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
        )}
        {confirmLabel}
      </button>
    </div>
  );
}
