const token = location.hash.slice(1);
history.replaceState(null, '', location.pathname);
const button = document.querySelector('button');
const message = document.querySelector('p');
async function submit(op) {
  button.disabled = true;
  try {
    const r = await fetch('/api/system_handler?action=preferences28', {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, op }),
    });
    if (!r.ok) throw Error();
    const data = await r.json();
    document.querySelector('h1').textContent = data.brand;
    message.textContent = data.done
      ? 'Sua inscrição em e-mails promocionais desta marca está cancelada.'
      : 'Você pode cancelar os e-mails promocionais desta marca. Os avisos sobre compras continuam disponíveis.';
    button.hidden = data.done;
  } catch {
    message.textContent =
      'Não foi possível verificar a inscrição. Reabra o link original ou entre em contato com a marca.';
  } finally {
    button.disabled = false;
  }
}
button.addEventListener('click', () => submit('unsubscribe'));
submit('preview');
