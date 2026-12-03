// The sample files the playground starts from. They are bad on purpose: each
// one shows a different group of checks.

export const SAMPLES = [
  {
    name: 'Landing page',
    file: 'index.html',
    source: `<!doctype html>
<html lang="en">
<head>
  <title>Northwind Freight</title>
</head>
<body>
  <section class="hero bg-gradient-to-r from-indigo-500 to-purple-600">
    <h1>Revolutionary shipping 🚀</h1>
    <p>Seamless logistics — for teams of all sizes.</p>
    <a href="#" class="rounded-full">Get Started</a>
    <img src="truck.png" />
  </section>
  <section>
    <h2>Trusted by 10,000 customers</h2>
    <blockquote>It saved us hours.</blockquote>
  </section>
</body>
</html>
`,
  },
  {
    name: 'Component',
    file: 'Card.tsx',
    source: `export function InvoiceCard({ invoice, onPay }) {
  return (
    <div className="card p-4 shadow" onClick={onPay}>
      <h3>Invoice {invoice.number}</h3>
      <p className="text-gray-400 bg-white">Due soon</p>
      <button className="bg-indigo-600 text-white">Pay</button>
    </div>
  )
}
`,
  },
  {
    name: 'Styles',
    file: 'styles.css',
    source: `.hero {
  height: 100vh;
  background: linear-gradient(90deg, #6366f1, #a855f7);
  font-family: Inter, sans-serif;
}

.card {
  width: 1200px;
  font-size: 12px;
  animation: spin 2s infinite;
}
`,
  },
  {
    name: 'Readme',
    file: 'README.md',
    source: `# Project

Certainly! Here is the plan. This revolutionary tool is a seamless way to
empower your team — it is game-changing.

## Get Started

TODO: write the docs.
`,
  },
]
