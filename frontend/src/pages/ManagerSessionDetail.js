import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Badge } from "../components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "../components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "../components/ui/select";
import { toast } from "sonner";
import {
  ArrowLeft, Loader2, CheckCircle2, XCircle, Pencil, Link2,
  Copy, Check, Users, FileCheck, Clock
} from "lucide-react";

const SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];

export default function ManagerSessionDetail() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editDialog, setEditDialog] = useState(null);
  const [editForm, setEditForm] = useState({ player_name: "", squad_number: "", items: [] });
  const [saving, setSaving] = useState(false);
  const [consolidating, setConsolidating] = useState(false);
  const [poNumber, setPoNumber] = useState("");
  const [copied, setCopied] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [sessRes, subsRes] = await Promise.all([
        api.get(`/player-sessions/${sessionId}`),
        api.get(`/player-sessions/${sessionId}/submissions`),
      ]);
      setSession(sessRes.data);
      setSubmissions(subsRes.data);
    } catch { toast.error("Failed to load session"); }
    finally { setLoading(false); }
  }, [sessionId]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleApprove = async (subId) => {
    try {
      await api.put(`/player-sessions/${sessionId}/submissions/${subId}/approve`);
      toast.success("Submission approved");
      loadData();
    } catch { toast.error("Approval failed"); }
  };

  const handleReject = async (subId) => {
    try {
      await api.put(`/player-sessions/${sessionId}/submissions/${subId}/reject`);
      toast.success("Submission rejected");
      loadData();
    } catch { toast.error("Rejection failed"); }
  };

  const openEdit = (sub) => {
    setEditForm({
      player_name: sub.player_name,
      squad_number: sub.squad_number,
      items: sub.items.map((i) => ({ ...i }))
    });
    setEditDialog(sub);
  };

  const handleSaveEdit = async () => {
    setSaving(true);
    try {
      await api.put(`/player-sessions/${sessionId}/submissions/${editDialog.id}`, editForm);
      toast.success("Submission updated");
      setEditDialog(null);
      loadData();
    } catch { toast.error("Save failed"); }
    finally { setSaving(false); }
  };

  const handleConsolidate = async () => {
    if (!poNumber.trim()) { toast.error("Enter a PO Number"); return; }
    setConsolidating(true);
    try {
      await api.post(`/player-sessions/${sessionId}/consolidate?po_number=${encodeURIComponent(poNumber.trim())}`);
      toast.success("Order consolidated!");
      loadData();
    } catch (err) { toast.error(err.response?.data?.detail || "Consolidation failed"); }
    finally { setConsolidating(false); }
  };

  const playerLink = session ? `${window.location.origin}/player/${session.code}` : "";
  const handleCopy = () => {
    navigator.clipboard.writeText(playerLink);
    setCopied(true);
    toast.success("Link copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  const approvedCount = submissions.filter((s) => s.status === "APPROVED").length;
  const pendingCount = submissions.filter((s) => s.status === "SUBMITTED").length;

  if (loading) {
    return <div className="flex items-center justify-center h-screen"><Loader2 className="w-6 h-6 animate-spin text-zinc-500" /></div>;
  }

  if (!session) {
    return <div className="flex items-center justify-center h-screen"><p className="text-zinc-500">Session not found</p></div>;
  }

  return (
    <div className="min-h-screen" data-testid="manager-session-detail">
      {/* Header */}
      <div className="px-6 lg:px-8 py-8 border-b border-zinc-800/60">
        <div className="flex items-center gap-4 mb-4">
          <button onClick={() => navigate("/manager/sessions")} className="text-zinc-500 hover:text-white">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight uppercase text-white">{session.team_name}</h1>
              <Badge className={`rounded-none uppercase tracking-widest text-[10px] px-2 py-0.5 font-bold ${
                session.status === "CONSOLIDATED" ? "bg-green-600/15 text-green-500" : "bg-yellow-600/15 text-yellow-500"
              }`}>{session.status}</Badge>
            </div>
            <div className="flex items-center gap-4 mt-1">
              <span className="text-xs font-mono text-zinc-600">Code: {session.code}</span>
              <span className="text-xs font-mono text-zinc-600">{submissions.length} players</span>
              <span className="text-xs font-mono text-green-500">{approvedCount} approved</span>
              <span className="text-xs font-mono text-yellow-500">{pendingCount} pending</span>
            </div>
          </div>
        </div>
        {/* Player Link */}
        {session.status === "ACTIVE" && (
          <div className="flex items-center gap-2 bg-zinc-950 border border-zinc-800 rounded-sm px-4 py-2 mt-4 max-w-xl">
            <Link2 className="w-4 h-4 text-zinc-600 flex-shrink-0" />
            <code className="flex-1 text-xs font-mono text-zinc-400 truncate">{playerLink}</code>
            <button onClick={handleCopy} className="text-zinc-500 hover:text-white flex-shrink-0">
              {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        )}
      </div>

      {/* Status Tracker */}
      <div className="px-6 lg:px-8 py-6">
        {/* Submissions Table */}
        {submissions.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-zinc-800 rounded-sm">
            <Users className="w-10 h-10 text-zinc-700 mx-auto mb-3" />
            <p className="text-zinc-600 text-sm uppercase tracking-wider">No player submissions yet</p>
            <p className="text-xs text-zinc-700 mt-1">Share the link with your players to get started</p>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="hidden lg:grid grid-cols-12 gap-4 px-5 py-2 text-[10px] font-bold tracking-widest uppercase text-zinc-600">
              <div className="col-span-2">Player</div>
              <div className="col-span-1">#</div>
              <div className="col-span-4">Items</div>
              <div className="col-span-1">Notes</div>
              <div className="col-span-2">Status</div>
              <div className="col-span-2 text-right">Actions</div>
            </div>
            {submissions.map((sub) => (
              <div key={sub.id}
                className="border border-zinc-800/60 rounded-sm px-5 py-4 hover:bg-zinc-900/20 transition-colors duration-200"
                data-testid={`submission-row-${sub.id}`}
              >
                <div className="lg:grid lg:grid-cols-12 lg:gap-4 lg:items-center">
                  <div className="col-span-2">
                    <p className="text-sm font-bold text-white uppercase tracking-wide">{sub.player_name}</p>
                    <p className="text-[10px] font-mono text-zinc-600 lg:hidden">#{sub.squad_number} &middot; {sub.submitted_at?.slice(0, 10)}</p>
                  </div>
                  <div className="col-span-1 hidden lg:block">
                    <span className="text-sm font-mono text-zinc-400">#{sub.squad_number || "—"}</span>
                  </div>
                  <div className="col-span-4 mt-2 lg:mt-0">
                    <div className="flex flex-wrap gap-1.5">
                      {sub.items?.map((item, i) => (
                        <span key={i} className="text-[10px] font-mono bg-zinc-900 border border-zinc-800 px-2 py-0.5 text-zinc-400 rounded-sm">
                          {item.product_title?.substring(0, 15)} — {item.size}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="col-span-1 hidden lg:block">
                    <span className="text-xs text-zinc-600 truncate">{sub.notes || "—"}</span>
                  </div>
                  <div className="col-span-2 mt-2 lg:mt-0">
                    <Badge className={`rounded-none uppercase tracking-widest text-[10px] px-2 py-0.5 font-bold ${
                      sub.status === "APPROVED" ? "bg-green-600/15 text-green-500" :
                      sub.status === "REJECTED" ? "bg-red-600/15 text-red-500" :
                      "bg-yellow-600/15 text-yellow-500"
                    }`}>{sub.status}</Badge>
                  </div>
                  <div className="col-span-2 mt-2 lg:mt-0 flex items-center justify-end gap-1">
                    {sub.status === "SUBMITTED" && session.status === "ACTIVE" && (
                      <>
                        <Button data-testid={`approve-${sub.id}`} onClick={() => handleApprove(sub.id)} size="sm" variant="ghost"
                          className="text-green-500 hover:text-green-400 h-8 w-8 p-0"><CheckCircle2 className="w-4 h-4" /></Button>
                        <Button data-testid={`reject-${sub.id}`} onClick={() => handleReject(sub.id)} size="sm" variant="ghost"
                          className="text-red-500 hover:text-red-400 h-8 w-8 p-0"><XCircle className="w-4 h-4" /></Button>
                      </>
                    )}
                    {session.status === "ACTIVE" && (
                      <Button data-testid={`edit-${sub.id}`} onClick={() => openEdit(sub)} size="sm" variant="ghost"
                        className="text-zinc-500 hover:text-white h-8 w-8 p-0"><Pencil className="w-3.5 h-3.5" /></Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Consolidate Section */}
        {session.status === "ACTIVE" && approvedCount > 0 && (
          <div className="mt-8 border border-zinc-800/60 rounded-sm p-6" data-testid="consolidate-section">
            <h2 className="text-sm font-bold tracking-widest uppercase text-white mb-2">Consolidate into Order</h2>
            <p className="text-xs text-zinc-500 mb-4">Merge all {approvedCount} approved submissions into a single master order for Kappa.</p>
            <div className="flex items-end gap-3">
              <div className="flex-1 max-w-xs">
                <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">PO Number</Label>
                <Input data-testid="consolidate-po-input" value={poNumber} onChange={(e) => setPoNumber(e.target.value)}
                  placeholder="PO-TEAM-001" className="mt-1 bg-zinc-950 border-zinc-800 rounded-sm h-10 text-white font-mono" />
              </div>
              <Button data-testid="consolidate-button" onClick={handleConsolidate} disabled={consolidating}
                className="bg-white text-black hover:bg-zinc-200 rounded-sm font-bold uppercase tracking-wider text-xs h-10 px-6">
                {consolidating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <FileCheck className="w-4 h-4 mr-2" />}
                Consolidate Order
              </Button>
            </div>
          </div>
        )}

        {session.status === "CONSOLIDATED" && session.master_order_id && (
          <div className="mt-8 border border-green-600/30 bg-green-600/5 rounded-sm p-6 text-center">
            <CheckCircle2 className="w-8 h-8 text-green-500 mx-auto mb-3" />
            <p className="text-sm font-bold text-white uppercase mb-1">Order Consolidated</p>
            <p className="text-xs text-zinc-500">Master Order ID: <code className="font-mono text-zinc-400">{session.master_order_id}</code></p>
            <Button onClick={() => navigate("/admin/orders")} variant="outline"
              className="mt-4 border-zinc-700 text-zinc-400 hover:text-white rounded-sm uppercase tracking-wider text-xs">
              View in Orders
            </Button>
          </div>
        )}
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editDialog} onOpenChange={() => setEditDialog(null)}>
        <DialogContent className="bg-zinc-950 border border-zinc-800 rounded-sm sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold tracking-tight uppercase text-white">
              Edit Submission
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">Player Name</Label>
                <Input value={editForm.player_name} onChange={(e) => setEditForm({ ...editForm, player_name: e.target.value })}
                  className="mt-1 bg-zinc-950 border-zinc-800 rounded-sm h-10 text-white" />
              </div>
              <div>
                <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">Squad #</Label>
                <Input value={editForm.squad_number} onChange={(e) => setEditForm({ ...editForm, squad_number: e.target.value })}
                  className="mt-1 bg-zinc-950 border-zinc-800 rounded-sm h-10 text-white font-mono" />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">Items</Label>
              {editForm.items.map((item, i) => (
                <div key={`${item.product_id || item.product_title}-${i}`} className="flex items-center gap-3 bg-zinc-900/50 rounded-sm px-3 py-2">
                  <span className="text-xs text-white flex-1 uppercase tracking-wide">{item.product_title?.substring(0, 25)}</span>
                  <Select value={item.size} onValueChange={(val) => {
                    const next = [...editForm.items];
                    next[i] = { ...next[i], size: val };
                    setEditForm({ ...editForm, items: next });
                  }}>
                    <SelectTrigger className="w-20 h-8 bg-zinc-950 border-zinc-800 rounded-sm text-white font-mono text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-950 border-zinc-800">
                      {SIZES.map((s) => <SelectItem key={s} value={s} className="font-mono text-xs">{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button onClick={() => setEditDialog(null)} variant="outline" className="border-zinc-700 text-zinc-400 rounded-sm uppercase tracking-wider text-xs">Cancel</Button>
            <Button onClick={handleSaveEdit} disabled={saving} className="bg-white text-black hover:bg-zinc-200 rounded-sm font-bold uppercase tracking-wider text-xs">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
