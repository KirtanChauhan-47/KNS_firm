import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Empty, ErrorState, Loading } from "../../components/common/common";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import { Field } from "../../components/ui/fields";
import { formatDate } from "../../lib/format";
import { keys } from "../../lib/query";
import { services } from "../../services";
import type { Profile } from "../../types/domain";
import { useAdminDataMode } from "./layout";

const pageSize = 5;

export default function AdminUsers() {
  const sample = useAdminDataMode();
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  const [selected, select] = useState<Profile>();
  const query = useQuery({
    queryKey: keys.adminUsers(sample),
    queryFn: () => services.adminUsers.list(sample),
  });
  const items =
    query.data?.filter((user) =>
      [user.name, user.company, user.email, user.role]
        .join(" ")
        .toLowerCase()
        .includes(term.trim().toLowerCase()),
    ) ?? [];
  const total = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(page, total);
  return (
    <>
      <div className="admin-title">
        <div>
          <h1>Users</h1>
          <p>Browse account roles and registration status.</p>
        </div>
      </div>
      <section className="dashboard-panel">
        <div className="admin-filter">
          <Field label="Search users">
            <input
              type="search"
              placeholder="Name, email or company"
              value={term}
              onChange={(event) => {
                setTerm(event.target.value);
                setPage(1);
              }}
            />
          </Field>
        </div>
        {query.isPending ? (
          <Loading label="Loading users…" />
        ) : query.isError ? (
          <ErrorState error={query.error} retry={() => void query.refetch()} />
        ) : items.length ? (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Company</th>
                    <th scope="col">Role</th>
                    <th scope="col">Status</th>
                    <th scope="col">Registration</th>
                    <th scope="col">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {items
                    .slice((current - 1) * pageSize, current * pageSize)
                    .map((user) => (
                      <tr key={user.id}>
                        <th scope="row">{user.name}</th>
                        <td>{user.company}</td>
                        <td className="capitalize">{user.role}</td>
                        <td>{user.status}</td>
                        <td>{formatDate(user.createdAt)}</td>
                        <td>
                          <Button
                            variant="outline"
                            aria-label={"View " + user.name}
                            onClick={() => select(user)}
                          >
                            View
                          </Button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            <div className="pagination" aria-label="User pagination">
              <Button
                variant="outline"
                disabled={current <= 1}
                onClick={() => setPage(current - 1)}
              >
                Previous
              </Button>
              <span aria-live="polite">
                Page {current} of {total}
              </span>
              <Button
                variant="outline"
                disabled={current >= total}
                onClick={() => setPage(current + 1)}
              >
                Next
              </Button>
            </div>
          </>
        ) : (
          <Empty title={term ? "No matching users" : "No users to display"}>
            {term
              ? "Try a different search."
              : "Show sample data to explore the user table."}
          </Empty>
        )}
      </section>
      {selected && (
        <Dialog title={selected.name} onClose={() => select(undefined)}>
          <dl className="facts">
            <div>
              <dt>Email</dt>
              <dd>{selected.email}</dd>
            </div>
            <div>
              <dt>Company</dt>
              <dd>{selected.company}</dd>
            </div>
            <div>
              <dt>Role</dt>
              <dd className="capitalize">{selected.role}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{selected.status}</dd>
            </div>
            <div>
              <dt>Registered</dt>
              <dd>{formatDate(selected.createdAt)}</dd>
            </div>
          </dl>
        </Dialog>
      )}
    </>
  );
}
