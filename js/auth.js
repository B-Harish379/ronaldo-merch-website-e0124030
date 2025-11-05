document.addEventListener('DOMContentLoaded', ()=>{
  const form = document.getElementById('auth-form');
  const msg = document.getElementById('msg');
  form.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const data = new FormData(form);
    const body = { username: data.get('username'), password: data.get('password') };
    const res = await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    if (res.ok) { msg.textContent='Logged in'; setTimeout(()=>window.location.href='index.html',700); }
    else { const j = await res.json(); msg.textContent = j.error || 'Login failed'; }
  });

  document.getElementById('register').addEventListener('click', async ()=>{
    const data = new FormData(form);
    const body = { username: data.get('username'), password: data.get('password') };
    const res = await fetch('/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    if (res.ok) { document.getElementById('msg').textContent='Registered and logged in'; setTimeout(()=>window.location.href='index.html',700); }
    else { const j = await res.json(); document.getElementById('msg').textContent = j.error || 'Register failed'; }
  });
});
