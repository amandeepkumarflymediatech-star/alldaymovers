import React from "react";
import type { Metadata } from "next";
import { AdminDashboard } from "@/components/AdminDashboard";
import "./admin.css";

export const metadata: Metadata = {
  title: "Admin Panel | All Day Movers",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminPage() {
  return <AdminDashboard />;
}
