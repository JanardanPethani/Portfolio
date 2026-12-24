// Table for articles. It scrolls sideways when it is wider than the text.
import React from "react";

interface Props {
  children: React.ReactNode;
}

// The scrolling box takes focus so the keyboard can scroll it.
const Table = ({ children }: Props) => (
  <div
    tabIndex={0}
    role="region"
    aria-label="Comparison table"
    className="my-7 overflow-x-auto rounded-lg border border-border focus-visible:outline-2 focus-visible:outline-ring"
  >
    <table className="w-full border-collapse">{children}</table>
  </div>
);

const TableHead = ({ children }: Props) => <thead className="bg-muted">{children}</thead>;

const TableBody = ({ children }: Props) => <tbody>{children}</tbody>;

const TableRow = ({ children }: Props) => (
  <tr className="border-t border-border first:border-t-0">{children}</tr>
);

const TableHeader = ({ children }: Props) => <th scope="col">{children}</th>;

const TableCell = ({ children }: Props) => <td>{children}</td>;

export { Table, TableHead, TableBody, TableRow, TableHeader, TableCell };
