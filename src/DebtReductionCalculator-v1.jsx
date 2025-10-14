import React, { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  PieChart,
  Pie,
} from "recharts";
import { motion } from "framer-motion";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./components/ui/tabs";

export default function DebtReductionCalculator() {
  const emptyDebt = () => ({
    id: Date.now() + Math.random(),
    name: "New Debt",
    balance: 1000,
    apr: 18,
    minPayment: 25,
  });

  const [debts, setDebts] = useState([emptyDebt()]);
  const [monthlyExtra, setMonthlyExtra] = useState(0);
  const [method, setMethod] = useState("avalanche");
  const [logs, setLogs] = useState([]);
  const [chartData, setChartData] = useState({
    total: [],
    perDebt: {},
    interest: [],
  });

  const totalBalance = debts.reduce((s, d) => s + Number(d.balance || 0), 0);

  useEffect(() => {
    setChartData({
      total: [{ month: 0, total: Number(totalBalance.toFixed(2)) }],
      perDebt: {},
      interest: [],
    });
  }, []);

  function updateDebt(id, patch) {
    setDebts((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  }

  function addDebt() {
    setDebts((p) => [...p, emptyDebt()]);
  }

  function removeDebt(id) {
    setDebts((p) => p.filter((d) => d.id !== id));
  }

  function processMonth(stateDebts, extraAmount) {
    const afterInterest = stateDebts.map((d) => {
      const monthlyRate = (Number(d.apr) || 0) / 100 / 12;
      const interest = Number(d.balance) * monthlyRate;
      return {
        ...d,
        interest,
        balance: Number((Number(d.balance) + interest).toFixed(8)),
      };
    });

    let remainingExtra = Number(extraAmount || 0);
    const payments = afterInterest.map((d) => {
      const min = Math.min(Number(d.minPayment) || 0, Number(d.balance));
      d.balance = Number((Number(d.balance) - min).toFixed(8));
      return { id: d.id, name: d.name, paid: min };
    });

    const order = afterInterest
      .map((d) => ({ ...d }))
      .filter((d) => d.balance > 0)
      .sort((a, b) =>
        method === "snowball"
          ? a.balance - b.balance
          : b.apr - a.apr || b.balance - a.balance
      );

    const extraPayments = [];
    for (let target of order) {
      if (remainingExtra <= 0) break;
      const debtIndex = afterInterest.findIndex((x) => x.id === target.id);
      const canPay = Math.min(remainingExtra, afterInterest[debtIndex].balance);
      afterInterest[debtIndex].balance = Number(
        (afterInterest[debtIndex].balance - canPay).toFixed(8)
      );
      remainingExtra -= canPay;
      extraPayments.push({ id: target.id, paid: canPay });
    }

    const paymentSummary = afterInterest.map((d) => {
      const minPaid = payments.find((p) => p.id === d.id)?.paid || 0;
      const extraPaid = extraPayments.find((p) => p.id === d.id)?.paid || 0;
      const interest = d.interest || 0;
      return {
        id: d.id,
        name: d.name,
        balance: d.balance,
        interest,
        paid: minPaid + extraPaid,
      };
    });

    return { newDebts: afterInterest, payments: paymentSummary };
  }

  function advanceMonth() {
    const cloned = debts.map((d) => ({ ...d }));
    const { newDebts, payments } = processMonth(cloned, Number(monthlyExtra || 0));
    setDebts(newDebts.map((d) => ({ ...d, balance: Number(d.balance.toFixed(2)) })));

    const monthIndex = logs.length + 1;
    const totalRemaining = newDebts.reduce((s, d) => s + Number(d.balance), 0);

    const logEntry = {
      month: monthIndex,
      date: new Date().toISOString(),
      payments,
      totalRemaining: Number(totalRemaining.toFixed(2)),
    };
    setLogs((p) => [...p, logEntry]);

    setChartData((prev) => {
      const updatedTotal = [
        ...prev.total,
        { month: monthIndex, total: Number(totalRemaining.toFixed(2)) },
      ];
      const updatedPerDebt = { ...prev.perDebt };
      const updatedInterest = [...prev.interest];

      payments.forEach((p) => {
        if (!updatedPerDebt[p.name]) updatedPerDebt[p.name] = [];
        const debtBal = newDebts.find((d) => d.id === p.id)?.balance || 0;
        updatedPerDebt[p.name].push({
          month: monthIndex,
          balance: debtBal,
          interest: p.interest,
        });
      });

      let interestTotal = payments.reduce((sum, p) => sum + p.interest, 0);
      updatedInterest.push({ month: monthIndex, interest: interestTotal });

      return { total: updatedTotal, perDebt: updatedPerDebt, interest: updatedInterest };
    });
  }

  function resetAll() {
    setDebts([emptyDebt()]);
    setLogs([]);
    setChartData({ total: [], perDebt: {}, interest: [] });
  }

  // Prepare data for Cumulative Payments
  let cumulativeTotal = 0;
  const cumulativePayments = logs.map((l) => {
    cumulativeTotal += l.payments.reduce((sum, p) => sum + p.paid, 0);
    return {
      month: l.month,
      cumulativePaid: cumulativeTotal,
    };
  });

  // Prepare data for Debt Reduction Rate
  const reductionRate = chartData.total.map((d, i) => ({
    month: d.month,
    reductionRate: i === 0 ? 0 : chartData.total[i - 1].total - d.total,
  }));

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-4 sm:p-6 lg:p-8 max-w-full sm:max-w-5xl lg:max-w-7xl mx-auto bg-gradient-to-br from-gray-50 to-gray-100 rounded-3xl shadow-xl"
    >
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-6">
  <img
    src="/debtreductionApp.png"
    alt="App Logo"
    className="w-12 h-12 sm:w-14 sm:h-14 object-contain drop-shadow-md"
  />
  <h1 className="text-2xl sm:text-3xl font-bold text-indigo-700 text-center sm:text-left">
    💸 Debt Reduction Calculator
  </h1>
</div>


      {/* Debt Table & Settings */}
      <div className="flex flex-col md:flex-row gap-6 md:gap-8 mb-8">
        {/* Debt Table */}
        <motion.div className="flex-1 p-4 sm:p-6 bg-white border rounded-2xl shadow-sm overflow-x-auto">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">Your Debts</h2>
          <table className="w-full min-w-[600px] border-collapse text-sm">
            <thead className="text-gray-600 border-b font-semibold bg-gray-50">
              <tr>
                <th className="text-left py-2 px-2">Name</th>
                <th className="text-center py-2 px-2">Balance (£)</th>
                <th className="text-center py-2 px-2">APR (%)</th>
                <th className="text-center py-2 px-2">Min Payment (£)</th>
                <th className="text-center py-2 px-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {debts.map((d) => (
                <tr key={d.id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="py-2 px-2">
                    <input
                      className="w-full p-2 border rounded-lg"
                      value={d.name}
                      onChange={(e) => updateDebt(d.id, { name: e.target.value })}
                    />
                  </td>
                  <td className="py-2 px-2 text-center">
                    <input
                      type="number"
                      className="w-full sm:w-24 p-2 border rounded-lg text-center"
                      value={d.balance}
                      onChange={(e) => updateDebt(d.id, { balance: Number(e.target.value) })}
                    />
                  </td>
                  <td className="py-2 px-2 text-center">
                    <input
                      type="number"
                      className="w-full sm:w-20 p-2 border rounded-lg text-center"
                      value={d.apr}
                      onChange={(e) => updateDebt(d.id, { apr: Number(e.target.value) })}
                    />
                  </td>
                  <td className="py-2 px-2 text-center">
                    <input
                      type="number"
                      className="w-full sm:w-24 p-2 border rounded-lg text-center"
                      value={d.minPayment}
                      onChange={(e) => updateDebt(d.id, { minPayment: Number(e.target.value) })}
                    />
                  </td>
                  <td className="py-2 px-2 text-center">
                    <button
                      className="p-2 bg-red-500 text-white rounded-lg hover:bg-red-600 w-full sm:w-auto"
                      onClick={() => removeDebt(d.id)}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button
            className="mt-3 w-full sm:w-auto px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            onClick={addDebt}
          >
            + Add Another Debt
          </button>
        </motion.div>

        {/* Settings Panel */}
        <motion.div className="flex-1 p-4 sm:p-6 bg-white border rounded-2xl shadow-sm">
          <h2 className="text-lg font-semibold mb-3 text-gray-800">Settings</h2>
          <label className="block font-medium text-gray-700 mb-1">
            Monthly Extra Payment (£)
          </label>
          <input
            type="number"
            className="w-full p-2 border rounded-lg mb-4"
            value={monthlyExtra}
            onChange={(e) => setMonthlyExtra(Number(e.target.value))}
          />

          <label className="block font-medium text-gray-700 mb-1">Repayment Method</label>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            className="w-full p-2 border rounded-lg mb-4"
          >
            <option value="avalanche">Avalanche (Highest APR first)</option>
            <option value="snowball">Snowball (Smallest balance first)</option>
          </select>

          <div className="flex flex-col sm:flex-row flex-wrap gap-2">
            <button
              className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              onClick={advanceMonth}
            >
              Advance 1 Month
            </button>
            <button
              className="flex-1 px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
              onClick={resetAll}
            >
              Reset
            </button>
          </div>
        </motion.div>
      </div>

      {/* Charts */}
      <motion.div className="mb-8 p-4 sm:p-6 bg-white rounded-2xl shadow overflow-x-auto">
        <h2 className="text-lg font-semibold mb-4 text-gray-800">📊 Debt Progress Charts</h2>
        <Tabs defaultValue="total" className="w-full">
          <TabsList className="flex justify-center mb-4 flex-wrap gap-2">
            <TabsTrigger value="total">Total Balance</TabsTrigger>
            <TabsTrigger value="perDebt">Each Debt</TabsTrigger>
            <TabsTrigger value="interest">Interest Paid</TabsTrigger>
            <TabsTrigger value="cumulative">Cumulative Payments</TabsTrigger>
            <TabsTrigger value="reductionRate">Debt Reduction Rate</TabsTrigger>
            <TabsTrigger value="composition">Debt Composition</TabsTrigger>
            <TabsTrigger value="monthlyInterest">Monthly Interest Breakdown</TabsTrigger>
          </TabsList>

          {/* Total Balance */}
          <TabsContent value="total">
            <ResponsiveContainer width="100%" height={350}>
              <AreaChart data={chartData.total}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(v) => `£${v.toFixed(2)}`} />
                <Area type="monotone" dataKey="total" stroke="#4f46e5" fill="#c7d2fe" />
              </AreaChart>
            </ResponsiveContainer>
          </TabsContent>

          {/* Each Debt */}
          <TabsContent value="perDebt">
            <ResponsiveContainer width="100%" height={350}>
              <LineChart>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(v) => `£${v.toFixed(2)}`} />
                <Legend />
                {Object.entries(chartData.perDebt).map(([name, data]) => (
                  <Line key={name} dataKey="balance" data={data} name={name} strokeWidth={2} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </TabsContent>

          {/* Interest Paid */}
          <TabsContent value="interest">
            <ResponsiveContainer width="100%" height={350}>
              <AreaChart data={chartData.interest}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(v) => `£${v.toFixed(2)}`} />
                <Area type="monotone" dataKey="interest" stroke="#16a34a" fill="#bbf7d0" />
              </AreaChart>
            </ResponsiveContainer>
          </TabsContent>

          {/* Cumulative Payments */}
          <TabsContent value="cumulative">
            <ResponsiveContainer width="100%" height={350}>
              <AreaChart data={cumulativePayments}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(v) => `£${v.toFixed(2)}`} />
                <Area type="monotone" dataKey="cumulativePaid" stroke="#f97316" fill="#fed7aa" />
              </AreaChart>
            </ResponsiveContainer>
          </TabsContent>

          {/* Debt Reduction Rate */}
          <TabsContent value="reductionRate">
            <ResponsiveContainer width="100%" height={350}>
              <LineChart data={reductionRate}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(v) => `£${v.toFixed(2)}`} />
                <Line type="monotone" dataKey="reductionRate" stroke="#e11d48" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </TabsContent>

          {/* Debt Composition */}
          <TabsContent value="composition">
            <ResponsiveContainer width="100%" height={350}>
              <PieChart>
                <Pie
                  data={debts}
                  dataKey="balance"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={120}
                  fill="#4f46e5"
                  label
                />
                <Tooltip formatter={(v) => `£${v.toFixed(2)}`} />
              </PieChart>
            </ResponsiveContainer>
          </TabsContent>

          {/* Monthly Interest Breakdown */}
          <TabsContent value="monthlyInterest">
            <ResponsiveContainer width="100%" height={350}>
              <AreaChart>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(v) => `£${v.toFixed(2)}`} />
                {Object.entries(chartData.perDebt).map(([name, data]) => (
                  <Area
                    key={name}
                    type="monotone"
                    dataKey="interest"
                    data={data.map((d) => ({ month: d.month, interest: d.interest || 0 }))}
                    stackId="1"
                    name={name}
                    strokeWidth={2}
                    fillOpacity={0.4}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </TabsContent>
        </Tabs>
      </motion.div>

      {/* Payment History */}
      <motion.div className="p-4 sm:p-6 bg-white rounded-2xl shadow overflow-x-auto">
        <h2 className="text-lg font-semibold mb-3 text-gray-800">Payment History</h2>
        <table className="w-full min-w-[600px] border-collapse text-sm">
          <thead className="text-gray-700 bg-gray-50 border-b font-semibold">
            <tr>
              <th className="py-2 px-3 text-left">Month</th>
              <th className="py-2 px-3 text-left">Debt Name</th>
              <th className="py-2 px-3 text-center">Paid (£)</th>
              <th className="py-2 px-3 text-center">Interest (£)</th>
              <th className="py-2 px-3 text-center">Remaining (£)</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) =>
              l.payments.map((p) => (
                <tr key={`${l.month}-${p.id}`} className="border-b hover:bg-gray-50">
                  <td className="py-2 px-3 text-gray-600">
                    Month #{l.month}
                    <div className="text-xs text-gray-400">
                      {new Date(l.date).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="py-2 px-3">{p.name}</td>
                  <td className="py-2 px-3 text-center">£{p.paid.toFixed(2)}</td>
                  <td className="py-2 px-3 text-center">£{p.interest.toFixed(2)}</td>
                  <td className="py-2 px-3 text-center">
                    £{Number(debts.find((d) => d.id === p.id)?.balance || 0).toFixed(2)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </motion.div>

      <div className="text-center text-gray-500 text-sm mt-6">
        ✨ Track your debt payoff over time — total balance, per-debt trends, interest paid, cumulative payments, and reduction rate.
      </div>
    </motion.div>
  );
}
