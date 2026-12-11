import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Empty, ErrorState, Loading } from "../../components/common/common";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import { Field } from "../../components/ui/fields";
import { enquiryStatuses } from "../../config/site";
import { formatDate } from "../../lib/format";
import { keys } from "../../lib/query";
import { services } from "../../services";
import type { Enquiry, EnquiryStatus } from "../../types/domain";
import { useAdminDataMode } from "./layout";

function EnquiryDetails({
  entry,
  close,
}: {
  entry: Enquiry;
  close: () => void;
}) {
  const client = useQueryClient();
  const [status, setStatus] = useState(entry.status);
  const mutation = useMutation({
    mutationFn: () => services.enquiries.setStatus(entry.id, status),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["admin", "enquiries"] });
    },
  });
  return (
    <Dialog title={"Enquiry " + entry.id} onClose={close}>
      <dl className="facts">
        <div>
          <dt>Customer</dt>
          <dd>{entry.name}</dd>
        </div>
        <div>
          <dt>Business</dt>
          <dd>
            {entry.company} · {entry.businessType}
          </dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>{entry.email}</dd>
        </div>
        <div>
          <dt>Phone</dt>
          <dd>{entry.phone}</dd>
        </div>
        <div>
          <dt>Location</dt>
          <dd>
            {entry.city}, {entry.state}
          </dd>
        </div>
        <div>
          <dt>Received</dt>
          <dd>{formatDate(entry.createdAt)}</dd>
        </div>
      </dl>
      <h3>Product requirements</h3>
      <ul className="history-list">
        {entry.requirements.map((line, i) => (
          <li key={i}>
            <strong>{line.product}</strong>
            <span>
              {line.quantity} {line.unit} · {line.frequency}
            </span>
          </li>
        ))}
      </ul>
      {entry.notes && (
        <>
          <h3>Additional requirements</h3>
          <p>{entry.notes}</p>
        </>
      )}
      <form
        className="form-stack"
        onSubmit={(event) => {
          event.preventDefault();
          mutation.mutate();
        }}
      >
        <Field label="Enquiry status">
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as EnquiryStatus);
              mutation.reset();
            }}
          >
            {enquiryStatuses.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </Field>
        {mutation.isError && <ErrorState error={mutation.error} />}
        {mutation.isSuccess && (
          <p className="notice success" role="status">
            Status saved for this session.
          </p>
        )}
        <Button
          className="self-start"
          type="submit"
          disabled={mutation.isPending}
        >
          {mutation.isPending ? "Saving…" : "Save status"}
        </Button>
      </form>
    </Dialog>
  );
}

export default function AdminEnquiries() {
  const sample = useAdminDataMode();
  const [term, setTerm] = useState("");
  const [status, setStatus] = useState("");
  const [selected, select] = useState<string>();
  const query = useQuery({
    queryKey: keys.adminEnquiries(sample),
    queryFn: () => services.enquiries.adminList(sample),
  });
  const items =
    query.data?.filter(
      (entry) =>
        (!status || entry.status === status) &&
        [
          entry.id,
          entry.name,
          entry.company,
          entry.email,
          ...entry.requirements.map((line) => line.product),
        ]
          .join(" ")
          .toLowerCase()
          .includes(term.trim().toLowerCase()),
    ) ?? [];
  const detail = query.data?.find((entry) => entry.id === selected);
  return (
    <>
      <div className="admin-title">
        <div>
          <h1>Enquiries</h1>
          <p>Review buyer requirements and update enquiry status.</p>
        </div>
      </div>
      <section className="dashboard-panel">
        <div className="admin-filter">
          <Field label="Search enquiries">
            <input
              type="search"
              placeholder="Reference, buyer or product"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
            />
          </Field>
          <Field label="Status">
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="">All statuses</option>
              {enquiryStatuses.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </Field>
        </div>
        {query.isPending ? (
          <Loading label="Loading enquiries…" />
        ) : query.isError ? (
          <ErrorState error={query.error} retry={() => void query.refetch()} />
        ) : items.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Reference</th>
                  <th scope="col">Buyer</th>
                  <th scope="col">Requirement</th>
                  <th scope="col">Received</th>
                  <th scope="col">Status</th>
                  <th scope="col">Details</th>
                </tr>
              </thead>
              <tbody>
                {items.map((entry) => (
                  <tr key={entry.id}>
                    <th scope="row">{entry.id}</th>
                    <td>
                      {entry.company}
                      <small>{entry.name}</small>
                    </td>
                    <td>
                      {entry.requirements.map((line, i) => (
                        <small key={i}>
                          {line.product} · {line.quantity} {line.unit} ·{" "}
                          {line.frequency}
                        </small>
                      ))}
                    </td>
                    <td>{formatDate(entry.createdAt)}</td>
                    <td>{entry.status}</td>
                    <td>
                      <Button
                        variant="outline"
                        aria-label={"View enquiry " + entry.id}
                        onClick={() => select(entry.id)}
                      >
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title={
              term || status
                ? "No matching enquiries"
                : "No enquiries to display"
            }
          >
            {term || status
              ? "Change your search or status filter."
              : "Show sample data to try enquiry management."}
          </Empty>
        )}
      </section>
      {detail && (
        <EnquiryDetails
          key={detail.id}
          entry={detail}
          close={() => select(undefined)}
        />
      )}
    </>
  );
}
