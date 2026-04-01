import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "../lib/api";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { toast } from "sonner";
import {
  Users, Plus, Loader2, ChevronRight, Link2, CheckCircle2, Clock, XCircle
} from "lucide-react";

const statusIcon = (status) => {
  if (status === "CONSOLIDATED") return <CheckCircle2 className="w-4 h-4 text-green-500" />;
  return <Clock className="w-4 h-4 text-yellow-500" />;
};

export default function ManagerDashboard() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadSessions = useCallback(async () => {
    try {
      const res = await api.get("/player-sessions");
      setSessions(res.data);
    } catch { toast.error("Failed to load sessions"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadSessions(); }, [loadSessions]);

  if (loading) {
    return <div className="flex items-center justify-center h-screen"><Loader2 className="w-6 h-6 animate-spin text-zinc-500" /></div>;
  }

  return (
    <div className="min-h-screen" data-testid="manager-dashboard">
      <div className="px-6 lg:px-8 py-8 border-b border-zinc-800/60 flex items-center justify-between">
        <div>
          <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-500">Player Mode</h3>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight uppercase text-white mt-1">Manager Dashboard</h1>
        </div>
        <Button data-testid="create-new-session" onClick={() => navigate("/order/player-setup")}
          className="bg-white text-black hover:bg-zinc-200 rounded-sm font-bold uppercase tracking-wider text-xs h-9">
          <Plus className="w-4 h-4 mr-1" /> New Session
        </Button>
      </div>

      <div className="px-6 lg:px-8 py-6">
        {sessions.length === 0 ? (
          <div className="text-center py-20">
            <Users className="w-12 h-12 text-zinc-700 mx-auto mb-4" strokeWidth={1.5} />
            <p className="text-zinc-500 uppercase tracking-wider text-sm mb-4">No player sessions yet</p>
            <Button onClick={() => navigate("/order/player-setup")} variant="outline"
              className="border-zinc-700 text-zinc-400 hover:text-white rounded-sm uppercase tracking-wider text-xs">
              Create First Session
            </Button>
          </div>
        ) : (
          <div className="space-y-3 animate-stagger">
            {sessions.map((session) => (
              <button
                key={session.id}
                data-testid={`session-row-${session.id}`}
                onClick={() => navigate(`/manager/sessions/${session.id}`)}
                className="w-full flex items-center justify-between px-5 py-4 border border-zinc-800/60 rounded-sm hover:bg-zinc-900/30 transition-colors duration-200 text-left"
              >
                <div className="flex items-center gap-4">
                  {statusIcon(session.status)}
                  <div>
                    <p className="text-sm font-bold text-white uppercase tracking-wider">{session.team_name}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-[10px] font-mono text-zinc-600">Code: {session.code}</span>
                      <span className="text-[10px] font-mono text-zinc-600">{session.created_at?.slice(0, 10)}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-zinc-400">{session.submission_count || 0} submitted</span>
                      <span className="text-xs font-mono text-green-500">{session.approved_count || 0} approved</span>
                    </div>
                    <p className="text-[10px] text-zinc-600 mt-0.5">{session.products?.length || 0} products</p>
                  </div>
                  <Badge className={`rounded-none uppercase tracking-widest text-[10px] px-2 py-0.5 font-bold ${
                    session.status === "CONSOLIDATED" ? "bg-green-600/15 text-green-500" : "bg-yellow-600/15 text-yellow-500"
                  }`}>
                    {session.status}
                  </Badge>
                  <ChevronRight className="w-4 h-4 text-zinc-600" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
