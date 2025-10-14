"use client";
import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Button } from "./components/ui/button";
import { Card, CardContent } from "./components/ui/card";

export default function DebtReductionCalculator() {
  const [debts, setDebts] = useState([
    { id: 1, name: "Credit Card", balance: 3000, rate: 18, payment: 150 },
    { id: 2, name: "Car Loan", balance: 8000, rate: 5, payment: 250 },
  ]);
  const [extraPayment, setExtraPayment] = useState(100);
  const [method, setMethod] = useState("avalanche");
  const [logs, setLogs] = useState([]);

  const addDebt = () =>
    setDebts([
      ...debts,
      { id: Date.now(), name: "New Debt", balance: 0, rate: 0, payment: 0 },
    ]);

  const removeDebt = (id) => setDebts(debts.filter((d) => d.id !== id));

  const calculatePayments = () => {
    let newLogs = [];
    let debtsCopy = JSON.parse(JSON.stringify(debts));

    let month = 1;
    while (debtsCopy.some((d) => d.balance > 0.01) && month <= 600) {
      if (method === "avalanche") debtsCopy.sort((a, b) => b.rate - a.rate);
      else debtsCopy.sort((a, b) => a.balance - b.balance);

      let totalInterest = 0;
      let payments = [];

      for (let debt of debtsCopy) {
        if (debt.balance <= 0) continue;
        let interest = (debt.balance * debt.rate) / 100 / 12;
        totalInterest += interest;

        let payment = Math.min(debt.payment, debt.balance + interest);
        debt.balance += interest - payment;

        payments.push({ id: debt.id, name: debt.name, paid: payment, interest });
      }

      // Add extra payment to target debt
      let target = debtsCopy.find((d) => d.balance > 0);
      if (target) {
        let extra = Math.min(extraPayment, target.balance);
        target.balance -= extra;
        payments.push({
          id: target.id,
          name: target.name,
          paid: extra,
          interest: 0,
        });
      }

      newLogs.push({
        month,
        date: new Date(2025, month - 1),
        payments,
        totalInterest,
      });

      month++;
    }

    setLogs(newLogs);
  };

  const reset = () => {
    setLogs([]);
    setDebts([
      { id: 1, name: "Credit Card", balance: 3000, rate: 18, payment: 150 },
      { id: 2, name: "Car Loan", balance: 8000, rate: 5, payment: 250 },
    ]);
    setExtraPayment(100);
  };

  // Chart Data
  const chartData = {
    total: logs.map((l) => ({
      month: l.month,
      total: debts.reduce(
        (sum, d) =>
          sum +
          (l.payments.find((p) => p.id === d.id)
            ? debts.find((dd) => dd.id === d.id)?.balance
            : 0),
        0
      ),
    })),
    interest: logs.map((l) => ({
      month: l.month,
      interest: l.totalInterest,
    })),
  };

  // Cumulative Payments
  let cumulativeTotal = 0;
  const cumulativePayments = logs.map((l) => {
    cumulativeTotal += l.payments.reduce((sum, p) => sum + p.paid, 0);
    return { month: l.month, cumulativePaid: cumulativeTotal };
  });

  // Reduction Rate
  const reductionRate = chartData.total.map((d, i) => ({
    month: d.month,
    reductionRate: i === 0 ? 0 : chartData.total[i - 1].total - d.total,
  }));

  // Debt composition pie
  const pieData = debts.map((d) => ({
    name: d.name,
    value: d.balance,
  }));
  const COLORS = ["#4F46E5", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6"];

  return (
    <motion.div
      className="max-w-6xl mx-auto p-4 sm:p-6 bg-gray-50 rounded-2xl shadow-lg"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      {/* 🌟 Header with Logo */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-6"
      >
        <img
          src="/debtreductionApp.png"
          alt="App Logo"
          className="w-12 h-12 sm:w-14 sm:h-14 object-contain drop-shadow-md"
        />
        <h1 className="text-2xl sm:text-3xl font-bold text-indigo-700 text-center sm:text-left">
          💸 Debt Reduction Calculator
        </h1>
      </motion.div>

      {/* Debt Inputs */}
      <div className="overflow-x-auto mb-4">
        <table className="w-full min-w-[600px] text-sm">
          <thead className="bg-indigo-100 text-indigo-700">
            <tr>
              <th className="p-2 text-left">Name</th>
              <th className="p-2 text-center">Balance (£)</th>
              <th className="p-2 text-center">Rate (%)</th>
              <th className="p-2 text-center">Payment (£)</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {debts.map((d, i) => (
              <tr key={d.id} className="border-b">
                <td className="p-2">
                  <input
                    className="border p-1 rounded w-full"
                    value={d.name}
                    onChange={(e) => {
                      const updated = [...debts];
                      updated[i].name = e.target.value;
                      setDebts(updated);
                    }}
                  />
                </td>
                <td className="p-2 text-center">
                  <input
                    type="number"
                    className="border p-1 rounded w-24 text-center"
                    value={d.balance}
                    onChange={(e) => {
                      const updated = [...debts];
                      updated[i].balance = +e.target.value;
                      setDebts(updated);
                    }}
                  />
                </td>
                <td className="p-2 text-center">
                  <input
                    type="number"
                    className="border p-1 rounded w-16 text-center"
                    value={d.rate}
                    onChange={(e) => {
                      const updated = [...debts];
                      updated[i].rate = +e.target.value;
                      setDebts(updated);
                    }}
                  />
                </td>
                <td className="p-2 text-center">
                  <input
                    type="number"
                    className="border p-1 rounded w-24 text-center"
                    value={d.payment}
                    onChange={(e) => {
                      const updated = [...debts];
                      updated[i].payment = +e.target.value;
                      setDebts(updated);
                    }}
                  />
                </td>
                <td className="p-2 text-center">
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => removeDebt(d.id)}
                  >
                    ✖
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Button onClick={addDebt} className="mb-6">
        ➕ Add Debt
      </Button>

      {/* Settings */}
      <div className="flex flex-wrap gap-4 mb-6 items-center">
        <div>
          <label className="mr-2 text-sm text-gray-600">Extra Payment:</label>
          <input
            type="number"
            value={extraPayment}
            onChange={(e) => setExtraPayment(+e.target.value)}
            className="border p-1 rounded w-24 text-center"
          />
        </div>
        <div>
          <label className="mr-2 text-sm text-gray-600">Method:</label>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            className="border p-1 rounded"
          >
            <option value="avalanche">Avalanche</option>
            <option value="snowball">Snowball</option>
          </select>
        </div>
        <Button onClick={calculatePayments}>💰 Calculate</Button>
        <Button variant="secondary" onClick={reset}>
          🔄 Reset
        </Button>
      </div>

      {/* 📊 Charts */}
      {logs.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Total Balance Over Time */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-semibold mb-2 text-gray-700">
                Total Balance Over Time
              </h3>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={chartData.total}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="total" stroke="#4F46E5" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Interest Paid */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-semibold mb-2 text-gray-700">
                Interest Paid Per Month
              </h3>
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={chartData.interest}>
                  <defs>
                    <linearGradient id="interest" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="month" />
                  <YAxis />
                  <CartesianGrid strokeDasharray="3 3" />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="interest"
                    stroke="#10B981"
                    fillOpacity={1}
                    fill="url(#interest)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Cumulative Payments */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-semibold mb-2 text-gray-700">
                Cumulative Payments
              </h3>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={cumulativePayments}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="cumulativePaid"
                    stroke="#F59E0B"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Debt Composition */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-semibold mb-2 text-gray-700">
                Debt Composition
              </h3>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name }) => name}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Payment History Section */}
<motion.div className="p-4 sm:p-6 bg-white rounded-2xl shadow overflow-x-auto">
  <h2 className="text-lg font-semibold mb-4 text-gray-800">Payment History</h2>

  <div className="overflow-x-auto">
    <table className="w-full min-w-[900px] border-collapse text-sm sm:text-base">
      <thead className="bg-gray-50 sticky top-0 z-10 border-b">
        <tr className="text-gray-700">
          <th className="py-3 px-5 text-left w-[10%]">Month</th>
          <th className="py-3 px-5 text-left w-[30%]">Debt Name</th>
          <th className="py-3 px-5 text-right w-[20%]">Paid (£)</th>
          <th className="py-3 px-5 text-right w-[20%]">Interest (£)</th>
          <th className="py-3 px-5 text-right w-[20%]">Remaining (£)</th>
        </tr>
      </thead>

      <tbody>
        {logs.map((l) => (
          <React.Fragment key={l.month}>
            {/* Month Header Row */}
            <tr className="bg-gray-100 font-medium text-gray-700">
              <td className="py-3 px-5" colSpan={5}>
                Month #{l.month} —{" "}
                <span className="text-gray-500 text-sm">
                  {new Date(l.date).toLocaleDateString()}
                </span>
              </td>
            </tr>

            {/* Payment Rows */}
            {l.payments.map((p) => (
              <tr
                key={`${l.month}-${p.id}`}
                className="border-b last:border-0 hover:bg-gray-50 transition-colors"
              >
                <td className="py-2 px-5 text-gray-500"></td>
                <td className="py-2 px-5">{p.name}</td>
                <td className="py-2 px-5 text-right">
                  <span className="inline-block min-w-[80px] text-right px-2 py-1 bg-green-100 text-green-800 rounded-full">
                    £{p.paid.toFixed(2)}
                  </span>
                </td>
                <td className="py-2 px-5 text-right">
                  <span className="inline-block min-w-[80px] text-right px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full">
                    £{p.interest.toFixed(2)}
                  </span>
                </td>
                <td className="py-2 px-5 text-right">
                  <span className="inline-block min-w-[80px] text-right px-2 py-1 bg-blue-100 text-blue-800 rounded-full">
                    £
                    {Number(debts.find((d) => d.id === p.id)?.balance || 0).toFixed(
                      2
                    )}
                  </span>
                </td>
              </tr>
            ))}
          </React.Fragment>
        ))}
      </tbody>
    </table>
  </div>
</motion.div>


      <div className="text-center text-gray-500 text-sm mt-6">
        ✨ Track your debt payoff progress over time — visualize totals,
        payments, interest, and composition.
      </div>
    </motion.div>
  );
}
