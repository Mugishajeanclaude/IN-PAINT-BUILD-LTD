import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { Badge } from "../Components/ui/Badge";
import { EmptyState, ErrorState, LoadingState } from "../Components/ui/States";
import DashboardShell from "../Components/DashboardShell";
import BackLink from "../Components/BackLink";
import { UserAvatar } from "../Components/ProfileMenu";
import { apiRequest } from "../services/api";
import { useNotifications } from "../context/useNotifications";

export default function AdminTeamList() {
  const notify = useNotifications();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest("/team")
      .then((data) => {
        if (!active) return;
        setMembers(Array.isArray(data.members) ? data.members : []);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Could not load team members. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleDelete(member) {
    if (!window.confirm(`Delete team member "${member.name}"? This cannot be undone.`)) return;
    setBusyId(member._id);
    setError("");
    try {
      await apiRequest(`/team/${member._id}`, { method: "DELETE" });
      setMembers((prev) => prev.filter((item) => item._id !== member._id));
      notify.success(`"${member.name}" has been removed from the team.`, "Team member deleted");
    } catch (err) {
      setError(err.message || "Could not delete this team member. Please try again.");
      notify.error(err.message || "Could not delete this team member. Please try again.", "Delete failed");
    } finally {
      setBusyId("");
    }
  }

  return (
    <DashboardShell title="Team Members" subtitle="Manage the founder and co-workers shown on the website.">
      <BackLink fallback="/admin" label="Back to Dashboard" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p className="text-sm text-ink-muted">
          {members.length} {members.length === 1 ? "person" : "people"} on the team
        </p>
        <Button as={Link} to="/admin/team/create" variant="accent" size="lg">
          + Add Team Member
        </Button>
      </div>

      <Card className="mt-6 p-6 sm:p-8">
        {loading ? (
          <LoadingState message="Loading team members…" />
        ) : error ? (
          <ErrorState message={error} />
        ) : members.length === 0 ? (
          <EmptyState
            title="No team members yet"
            description="Add the founder and co-workers here and they will appear on the Home and About pages."
            action={
              <Button as={Link} to="/admin/team/create" variant="accent">
                Add Team Member
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-navy-900">
              <thead>
                <tr className="border-b border-line text-left">
                  <th className="py-3 pr-4 font-semibold">Member</th>
                  <th className="py-3 pr-4 font-semibold">Bio</th>
                  <th className="py-3 pr-4 font-semibold">Order</th>
                  <th className="py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {members.map((member) => (
                  <tr key={member._id} className="border-b border-line align-top transition-colors hover:bg-navy-50">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        <UserAvatar user={{ avatar: member.photo, name: member.name }} className="h-12 w-12 text-base" />
                        <div>
                          <div className="font-medium whitespace-nowrap">{member.name}</div>
                          <div className="text-ink-muted">{member.role}</div>
                          {/founder/i.test(member.role || "") && (
                            <span className="mt-1 inline-block">
                              <Badge tone="orange">Founder</Badge>
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="max-w-xs py-3 pr-4 text-ink-muted">
                      <span className="line-clamp-2">{member.shortBio || member.bio || "—"}</span>
                    </td>
                    <td className="py-3 pr-4 text-ink-muted">{member.sortOrder}</td>
                    <td className="py-3">
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button as={Link} to={`/admin/team/edit/${member._id}`} variant="outline" size="sm">
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="danger"
                          size="sm"
                          disabled={busyId === member._id}
                          onClick={() => handleDelete(member)}
                        >
                          {busyId === member._id ? "Deleting…" : "Delete"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </DashboardShell>
  );
}
