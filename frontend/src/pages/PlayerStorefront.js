import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Badge } from "../components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "../components/ui/select";
import { toast } from "sonner";
import { Toaster } from "../components/ui/sonner";
import { Loader2, CheckCircle2, UserCheck, ShieldAlert } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];

export default function PlayerStorefront() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [playerName, setPlayerName] = useState("");
  const [squadNumber, setSquadNumber] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [selections, setSelections] = useState({});
  const [optionalAdded, setOptionalAdded] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const loadSession = useCallback(async () => {
    try {
      const res = await axios.get(`${BACKEND_URL}/api/player-sessions/by-code/${code}`);
      setSession(res.data);
      const defaults = {};
      res.data.products.forEach((p) => {
        if (p.required) defaults[p.product_id] = "";
      });
      setSelections(defaults);
    } catch {
      setError("Session not found or no longer active.");
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => { loadSession(); }, [loadSession]);

  const handleSizeChange = (productId, size) => {
    setSelections((prev) => ({ ...prev, [productId]: size }));
  };

  const toggleOptional = (productId) => {
    setOptionalAdded((prev) => {
      const next = { ...prev };
      if (next[productId]) {
        delete next[productId];
        setSelections((s) => { const { [productId]: _, ...rest } = s; return rest; });
      } else {
        next[productId] = true;
        setSelections((s) => ({ ...s, [productId]: "" }));
      }
      return next;
    });
  };

  const handleSubmit = async () => {
    if (!playerName.trim()) { toast.error("Enter your name"); return; }
    const requiredProducts = session.products.filter((p) => p.required);
    for (const rp of requiredProducts) {
      if (!selections[rp.product_id]) {
        toast.error(`Select a size for ${rp.product_title}`);
        return;
      }
    }
    for (const [pid, size] of Object.entries(selections)) {
      if (!size) {
        const prod = session.products.find((p) => p.product_id === pid);
        toast.error(`Select a size for ${prod?.product_title || "an item"}`);
        return;
      }
    }
    setSubmitting(true);
    try {
      const items = Object.entries(selections).map(([pid, size]) => {
        const prod = session.products.find((p) => p.product_id === pid);
        return {
          product_id: pid,
          product_title: prod?.product_title || "",
          gary_id: prod?.gary_id || "",
          bin_location: prod?.bin_location || "",
          size,
          quantity: 1
        };
      });
      await axios.post(`${BACKEND_URL}/api/player-sessions/${code}/submit`, {
        player_name: playerName.trim(),
        squad_number: squadNumber.trim(),
        email: email.trim(),
        items,
        notes: notes.trim()
      });
      setSubmitted(true);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-zinc-500" />
        <Toaster position="bottom-right" toastOptions={{ style: { background: "#18181b", border: "1px solid #27272a", color: "#fafafa" } }} />
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
        <div className="text-center px-6">
          <ShieldAlert className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white uppercase mb-2">Session Not Found</h1>
          <p className="text-sm text-zinc-500">{error}</p>
        </div>
        <Toaster position="bottom-right" toastOptions={{ style: { background: "#18181b", border: "1px solid #27272a", color: "#fafafa" } }} />
      </div>
    );
  }

  if (session.status !== "ACTIVE") {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
        <div className="text-center px-6">
          <ShieldAlert className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white uppercase mb-2">Session Closed</h1>
          <p className="text-sm text-zinc-500">This ordering session has been consolidated. Contact your manager.</p>
        </div>
        <Toaster position="bottom-right" toastOptions={{ style: { background: "#18181b", border: "1px solid #27272a", color: "#fafafa" } }} />
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
        <div className="text-center px-6" data-testid="player-submission-success">
          <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-6" />
          <h1 className="text-3xl font-bold text-white uppercase tracking-tight mb-2">Submitted!</h1>
          <p className="text-sm text-zinc-500 mb-2">Thanks {playerName}. Your sizes have been recorded.</p>
          <p className="text-xs text-zinc-600">Your club manager will review and approve your order.</p>
        </div>
        <Toaster position="bottom-right" toastOptions={{ style: { background: "#18181b", border: "1px solid #27272a", color: "#fafafa" } }} />
      </div>
    );
  }

  const requiredProducts = session.products.filter((p) => p.required);
  const optionalProducts = session.products.filter((p) => !p.required);

  return (
    <div className="min-h-screen bg-[#09090b]" data-testid="player-storefront">
      <Toaster position="bottom-right" toastOptions={{ style: { background: "#18181b", border: "1px solid #27272a", color: "#fafafa" } }} />
      {/* Header */}
      <div className="px-6 py-8 border-b border-zinc-800/60 max-w-2xl mx-auto">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-1 h-6 bg-red-600 rounded-full" />
          <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-500">Kappa Australia</h3>
        </div>
        <h1 className="text-2xl font-bold tracking-tight uppercase text-white">{session.team_name}</h1>
        <p className="text-sm text-zinc-500 mt-1">Select your sizes for the items below.</p>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-8 space-y-8">
        {/* Player Info */}
        <div className="space-y-4" data-testid="player-info-form">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">Your Name *</Label>
              <Input data-testid="player-name-input" value={playerName} onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Full name" className="mt-2 bg-zinc-950 border-zinc-800 rounded-sm h-11 text-white" />
            </div>
            <div>
              <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">Squad Number</Label>
              <Input data-testid="player-squad-input" value={squadNumber} onChange={(e) => setSquadNumber(e.target.value)}
                placeholder="e.g. 7" className="mt-2 bg-zinc-950 border-zinc-800 rounded-sm h-11 text-white font-mono" />
            </div>
          </div>
          <div>
            <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">Email (optional)</Label>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com"
              className="mt-2 bg-zinc-950 border-zinc-800 rounded-sm h-10 text-white text-sm" />
          </div>
        </div>

        {/* Required Items */}
        {requiredProducts.length > 0 && (
          <div>
            <h2 className="text-sm font-bold tracking-widest uppercase text-zinc-400 mb-4 flex items-center gap-2">
              Required Items
              <Badge className="rounded-none bg-red-600/15 text-red-500 text-[10px]">{requiredProducts.length}</Badge>
            </h2>
            <div className="space-y-3">
              {requiredProducts.map((product) => (
                <div key={product.product_id}
                  className="flex items-center justify-between px-5 py-4 border border-zinc-800/60 rounded-sm"
                  data-testid={`player-required-${product.product_id}`}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-sm overflow-hidden bg-zinc-900">
                      <img src={product.image} alt={product.product_title} className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white uppercase tracking-wide">{product.product_title}</p>
                      <p className="text-xs font-mono text-zinc-500">${product.base_price?.toFixed(2)}</p>
                    </div>
                  </div>
                  <Select value={selections[product.product_id] || ""} onValueChange={(val) => handleSizeChange(product.product_id, val)}>
                    <SelectTrigger className="w-24 h-10 bg-zinc-950 border-zinc-800 rounded-sm text-white font-mono" data-testid={`player-size-select-${product.product_id}`}>
                      <SelectValue placeholder="Size" />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-950 border-zinc-800">
                      {SIZES.map((s) => <SelectItem key={s} value={s} className="font-mono">{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Optional Items */}
        {optionalProducts.length > 0 && (
          <div>
            <h2 className="text-sm font-bold tracking-widest uppercase text-zinc-400 mb-4">Optional Items</h2>
            <div className="space-y-3">
              {optionalProducts.map((product) => {
                const added = !!optionalAdded[product.product_id];
                return (
                  <div key={product.product_id}
                    className={`flex items-center justify-between px-5 py-4 border rounded-sm transition-colors duration-200 ${
                      added ? "border-blue-600/40 bg-blue-600/5" : "border-zinc-800/60"
                    }`}
                    data-testid={`player-optional-${product.product_id}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-sm overflow-hidden bg-zinc-900">
                        <img src={product.image} alt={product.product_title} className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-white uppercase tracking-wide">{product.product_title}</p>
                        <p className="text-xs font-mono text-zinc-500">${product.base_price?.toFixed(2)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {added && (
                        <Select value={selections[product.product_id] || ""} onValueChange={(val) => handleSizeChange(product.product_id, val)}>
                          <SelectTrigger className="w-24 h-10 bg-zinc-950 border-zinc-800 rounded-sm text-white font-mono">
                            <SelectValue placeholder="Size" />
                          </SelectTrigger>
                          <SelectContent className="bg-zinc-950 border-zinc-800">
                            {SIZES.map((s) => <SelectItem key={s} value={s} className="font-mono">{s}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      )}
                      <Button onClick={() => toggleOptional(product.product_id)} variant="outline" size="sm"
                        className={`rounded-sm text-[10px] font-bold uppercase tracking-widest h-10 px-4 ${
                          added ? "border-blue-600 text-blue-400 hover:bg-blue-600/10" : "border-zinc-700 text-zinc-500 hover:text-white"
                        }`}>
                        {added ? "Remove" : "Add"}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Notes + Submit */}
        <div>
          <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">Embellishment Notes (optional)</Label>
          <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Custom name spelling, number preference"
            className="mt-2 bg-zinc-950 border-zinc-800 rounded-sm h-10 text-white text-sm" data-testid="player-notes-input" />
        </div>

        <Button data-testid="player-submit-button" onClick={handleSubmit} disabled={submitting}
          className="w-full bg-white text-black hover:bg-zinc-200 rounded-sm font-bold uppercase tracking-wider h-12 text-sm">
          {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <UserCheck className="w-4 h-4 mr-2" />}
          Submit My Sizes
        </Button>
      </div>
    </div>
  );
}
