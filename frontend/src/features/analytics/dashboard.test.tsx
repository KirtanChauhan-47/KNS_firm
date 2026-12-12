import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { analyticsFor } from "../../services/sample";
import { Dashboard } from "./dashboard";

it("renders six zero metrics, an empty analytics notice and no live activity", () => {
  render(<Dashboard data={analyticsFor(30, false)} activity={[]} />);
  expect(screen.getByText("Tracked sessions")).toBeVisible();
  expect(screen.getAllByText("0", { exact: true })).toHaveLength(5);
  expect(screen.getByText("Unavailable", { exact: true })).toBeVisible();
  expect(screen.getByRole("status")).toHaveTextContent(
    "No tracked activity for this period",
  );
  expect(screen.getByText("No recent activity")).toBeVisible();
});
