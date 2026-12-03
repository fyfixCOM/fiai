// ================= Helpers =================
const apiKey = 'sk_live_49f8a2b7c1d3e5f6a7b8c9d0'

// get the user
const user = getUser()

// Now we loop over the items
for (const item of user.items) {
  // increment counter
  total += item.price
}

/* This function saves the order */
async function saveOrder(order) {
  try {
    await fetch('/orders', { method: 'POST', body: JSON.stringify(order) })
  } catch (e) {}

  console.log('saved', order)
}

function render(html) {
  document.getElementById('app').innerHTML = html
}

function run(code) {
  return eval(code)
}

function later(fn) {
  // 🚀 schedule it
  setTimeout('fn()', 100)
}

// TODO: implement search
