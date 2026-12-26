/* TELAS DO MODO ONLINE: nome, criar sala, entrar em sala e a sala de espera.
   Não sabem nada das regras do jogo: recebem de fora os mapas, os craques e o que fazer quando a partida começa. */
import { Rede } from './rede.js';
import { permitido } from './endereco.js';

export function telasOnline(J) {
  const { $, mostra, grupo, guarda, CRAQUES, MAPAS } = J, txt = (tag, t, c = '') => { const e = document.createElement(tag); e.textContent = t; e.className = c; return e; };
  const JG = J.JOGOS, rede_ = () => !!JG[cfg.jogo].rede, cfg = { jogo: 'travinha', mapa: 'rua', minutos: 5, estilo: 'completo', formato: 'curto', nivel: 'normal', ...guarda.le('sala', {}) }; let privada = false, onde = '', tentando = false, alvo = null;
  const recado = (id, t = '', ruim = false) => { $(id).textContent = t; $(id).classList.toggle('ruim', ruim); };
  const avisoDe = () => ({ online: 'onEstado', salaCria: 'criaEstado', salaEntra: 'entraEstado', sala: 'salaEstado' })[onde];
  const vai = (id, foco) => { onde = id; mostra(id); $(id).scrollTop = 0; (foco && $(foco))?.focus({ preventScroll: true }); };
  const meuNome = () => { const n = $('onNome').value.trim(); guarda.poe('nome', n); return n; };

  const rede = new Rede({
    sala() { if (onde !== 'sala' && !J.emJogo()) mostraSala(); else if (onde === 'sala') pintaSala(); },
    lista(l) { if (onde === 'salaEntra') pintaLista(l); },
    erro(m) { const id = avisoDe(); if (id) recado(id, m.m, true); if (m.c === 'senha' && onde === 'salaEntra') $('eSenha').focus(); $('criaVai').disabled = $('entraVai').disabled = false; },
    comeca(m) { onde = ''; J.comeca(m, rede); J.comecou(); },
    pausa(m) { J.pausa(m); },
    ping() { if (onde === 'sala') pintaPings(); if (J.emJogo()) J.pintaSinal(); },
    caiu(volta) { if (J.emJogo()) J.caiu(true); else if (onde) { if (volta) recado(avisoDe(), 'A conexão caiu. Voltando...', true); else if (onde !== 'online') { abre('A conexão caiu.'); } } },
    fechou(m) { abre(m || 'A sala foi encerrada.'); }
  });

  /* acorda e conecta. No plano grátis o servidor dorme sem uso e leva perto de um minuto para acordar */
  async function conecta() {
    if (rede.ligada) return true; if (!permitido) { recado(avisoDe(), 'O modo online só funciona no site do jogo.', true); return false; } if (tentando) return false; tentando = true;
    recado(avisoDe(), 'Conectando...'); const ok = await rede.conecta(s => { const id = avisoDe(); if (id && s >= 4) recado(id, `Acordando o servidor. Pode levar 1 minuto (${s} s).`); }); tentando = false; const id = avisoDe(); if (!id) return ok; recado(id, ok ? '' : 'Não consegui falar com o servidor. Confira a internet e tente de novo.', !ok); return ok;
  }

  /* ---- primeira tela ---- */
  function abre(aviso) { J.fundo(cfg.jogo, cfg.mapa); $('onNome').value ||= guarda.le('nome', ''); recado('onEstado', aviso || '', !!aviso); vai('online', $('onNome').value ? 'onCriar' : 'onNome'); if (!rede.ligada && !aviso) conecta(); }
  const temNome = () => { if (meuNome()) return true; recado('onEstado', 'Escreva o seu nome primeiro.', true); $('onNome').focus(); return false; };
  $('onCriar').onclick = () => { if (!temNome()) return; J.som.clique(); recado('criaEstado'); pintaCria(); vai('salaCria', 'criaVai'); conecta(); };
  $('onEntrar').onclick = async () => { if (!temNome()) return; J.som.clique(); recado('entraEstado'); $('salas').replaceChildren(); alvo = null; vai('salaEntra', 'eCodigo'); if (await conecta() && onde === 'salaEntra') rede.manda({ t: 'lista' }); };
  $('onVolta').onclick = () => J.inicio();

  /* ---- criar: primeiro o mapa e as regras, depois quem pode entrar ---- */
  function pintaCria() {
    const muda = (k, v) => { cfg[k] = v; guarda.poe('sala', cfg); }; if (!JG[cfg.jogo]) cfg.jogo = 'travinha'; if (!MAPAS[cfg.mapa]?.[cfg.jogo]) cfg.mapa = Object.keys(MAPAS).find(k => MAPAS[k][cfg.jogo]); 
    grupo('sEstilo', [['simples', 'Simples'], ['completo', 'Completo']], cfg.estilo, k => muda('estilo', k));
    grupo('sJogo', Object.entries(JG).map(([k, g]) => [k, g.nome]), cfg.jogo, k => { muda('jogo', k); J.fundo(k, cfg.mapa); pintaCria(); vai('salaCria'); });
    grupo('sMapa', Object.entries(MAPAS).filter(([, m]) => m[cfg.jogo]).map(([k, m]) => [k, m.nome]), cfg.mapa, k => { muda('mapa', k); J.fundo(cfg.jogo, k); vai('salaCria'); });
    if (rede_()) grupo('sTempo', Object.entries(J.FORMATOS).map(([k, f]) => [k, f.nome]), cfg.formato, k => muda('formato', k)); else grupo('sTempo', [2, 3, 5].map(n => [String(n), `${cfg.jogo === 'praia' ? 3 : 2} x ${n} min`]), String(cfg.minutos), k => muda('minutos', +k));
    grupo('sNivel', Object.entries(J.NIVEIS).map(([k, n]) => [k, n.nome]), cfg.nivel, k => muda('nivel', k));
    grupo('sTipo', [['publica', 'Sala pública'], ['privada', 'Sala privada']], privada ? 'privada' : 'publica', k => { privada = k === 'privada'; $('cSenha').hidden = !privada; if (privada) $('sSenha').focus(); }); $('cSenha').hidden = !privada;
  }
  $('criaVai').onclick = async () => { const senha = $('sSenha').value.trim(); if (privada && senha.length < 3) { recado('criaEstado', 'A senha precisa ter 3 letras ou números, no mínimo.', true); $('sSenha').focus(); return; } $('criaVai').disabled = true; if (await conecta() && onde === 'salaCria') rede.manda({ t: 'cria', nome: meuNome(), privada, senha, cfg, craque: J.craque(), ajudas: J.ajudas }); setTimeout(() => { $('criaVai').disabled = false; }, 1500); };
  

  /* ---- entrar ---- */
  const regras = c => { const g = JG[c.jogo] || JG.travinha; return `${g.nome}, ${MAPAS[c.mapa]?.nome || ''}, ${g.rede ? J.FORMATOS[c.formato]?.nome : `${c.jogo === 'praia' ? '3 períodos' : '2 tempos'} de ${c.minutos} min`}, ${c.estilo === 'simples' ? 'simples' : 'completo'}`; };
  function pintaLista(l) {
    const foco = document.activeElement?.dataset?.sala; if (!l.length) { $('salas').replaceChildren(txt('li', 'Nenhuma sala aberta agora. Crie a sua e chame a turma.', 'vazia')); return; }
    $('salas').replaceChildren(...l.map(s => { const li = document.createElement('li'), b = document.createElement('button'), cheia = s.gente >= s.vagas; b.type = 'button'; b.dataset.sala = s.codigo; b.disabled = s.jogando || cheia; b.append(txt('b', `${s.privada ? '🔒 ' : ''}Sala de ${s.dono}`), txt('span', regras(s.cfg)), txt('i', s.jogando ? 'jogando' : cheia ? 'cheia' : `${s.gente} de ${s.vagas}`)); if (s.ping !== null) b.lastElementChild.insertAdjacentHTML('beforeend', J.sinalHTML(s.ping)); b.setAttribute('aria-pressed', alvo === s.codigo); b.onclick = () => { alvo = s.codigo; $('eCodigo').value = s.codigo; for (const o of $('salas').querySelectorAll('button')) o.setAttribute('aria-pressed', o === b); if (s.privada && !$('eSenha').value) { recado('entraEstado', 'Essa sala tem senha. Escreva a senha e aperte Entrar.'); $('eSenha').focus(); } else entra(); }; li.append(b); return li; })); if (foco) $('salas').querySelector(`[data-sala="${foco}"]`)?.focus();
  }
  async function entra() { const codigo = $('eCodigo').value.trim().toUpperCase(); if (codigo.length !== 4) { recado('entraEstado', 'Escolha uma sala da lista ou escreva o código de 4 letras.', true); return; } if (await conecta() && onde === 'salaEntra') rede.manda({ t: 'entra', codigo, senha: $('eSenha').value.trim(), nome: meuNome(), craque: J.craque(), ajudas: J.ajudas }); }
  $('entraVai').onclick = entra; for (const i of ['eCodigo', 'eSenha']) $(i).addEventListener('keydown', e => { if (e.key === 'Enter') entra(); }); $('sSenha').addEventListener('keydown', e => { if (e.key === 'Enter') $('criaVai').click(); }); $('onNome').addEventListener('keydown', e => { if (e.key === 'Enter' && temNome()) $('onCriar').focus(); });

  /* ---- a sala ---- */
  const eu = () => rede.sala?.gente.find(g => g.id === rede.id), ehDono = () => rede.sala?.dono === rede.id;
  function mostraSala() { if (!rede.sala?.cfg) return abre('A sala foi encerrada.'); const c = rede.sala.cfg; J.fundo(c.jogo, c.mapa); $('eSenha').value = ''; recado('salaEstado'); pintaSala(); vai('sala', 'salaPronto'); }
  function pintaSala() {
    const s = rede.sala, m = eu(); if (!s?.cfg || !m) return; const foco = document.activeElement?.dataset?.f; $('tSala').textContent = `Sala ${s.codigo}`; $('salaRegras').textContent = `${s.privada ? '🔒 Privada' : 'Pública'}. ${regras(s.cfg)}.`;
    $('salaTimes').replaceChildren(...[0, 1].map(t => { const d = document.createElement('div'), h = txt('h3', t ? 'Azul' : 'Vermelho'); h.style.background = J.CORES[t ? 'azul' : 'vermelho'].camisa; d.append(h, ...[t * 2, t * 2 + 1].map(i => { const g = s.gente.find(q => q.assento === i); if (!g) { const b = txt('button', 'Vaga livre', 'vaga'); b.type = 'button'; b.dataset.f = 'v' + i; b.title = 'Vir para esta vaga'; b.append(txt('small', 'a máquina joga, ou toque para vir')); b.onclick = () => rede.manda({ t: 'assento', i }); return b; }
      const p = document.createElement('p'), n = document.createElement('div'); p.className = g.pronto ? 'pronto' : ''; p.innerHTML = J.rosto(CRAQUES[g.craque]); n.append(txt('b', g.nome + (g.id === rede.id ? ' (você)' : '')), txt('small', (g.id === s.dono ? 'Anfitrião, ' : '') + (g.caiu ? 'caiu, esperando voltar' : g.pronto ? 'pronto' : 'ainda não está pronto'))); const w = txt('span', '', 'png'); w.dataset.id = g.id; p.append(n, w); return p; })); return d; }));
    $('salaRostos').replaceChildren(...CRAQUES.map((c, i) => { const b = document.createElement('button'), dono = s.gente.find(g => g.craque === i); b.type = 'button'; b.dataset.f = 'c' + i; b.innerHTML = J.rosto(c); b.append(txt('span', c.nome)); b.setAttribute('aria-pressed', dono?.id === rede.id); b.disabled = !!dono && dono.id !== rede.id; b.onclick = () => rede.manda({ t: 'craque', i }); return b; }));
    const p = $('salaPronto'), k = J.rotulo(); p.replaceChildren(txt('span', m.pronto ? 'Não estou pronto' : 'Estou pronto')); if (!J.toque || k) p.append(txt('kbd', k === 'ps' ? '□' : k ? 'X' : 'R')); p.classList.toggle('sim', m.pronto); p.setAttribute('aria-pressed', m.pronto);
    const c = $('salaComeca'), faltam = s.gente.filter(g => !g.pronto).length; c.hidden = !ehDono(); c.disabled = !s.pode; if (!$('salaEstado').classList.contains('ruim')) recado('salaEstado', s.gente.length < 2 ? `Chame a turma: o código é ${s.codigo}. Precisa de pelo menos 2 pessoas.` : faltam ? `Falta${faltam > 1 ? 'm' : ''} ${faltam} ${faltam > 1 ? 'pessoas ficarem prontas' : 'pessoa ficar pronta'}.` : ehDono() ? 'Todo mundo pronto. Pode começar!' : 'Todo mundo pronto. Esperando o anfitrião começar.');
    else setTimeout(() => { $('salaEstado').classList.remove('ruim'); if (onde === 'sala') pintaSala(); }, 2500); if (foco) document.querySelector(`#sala [data-f="${foco}"]`)?.focus(); pintaPings();
  }
  function pintaPings() { for (const w of document.querySelectorAll('#salaTimes .png')) { const g = rede.sala?.gente.find(q => q.id === +w.dataset.id); w.innerHTML = J.sinalHTML(g?.ping); } $('salaSinal').innerHTML = J.sinalHTML(rede.pingSala); $('salaSinal').title = 'Ping da sala'; }
  const pronto = () => { J.som.clique(); rede.manda({ t: 'pronto', v: !eu()?.pronto }); };
  $('salaPronto').onclick = pronto; $('salaComeca').onclick = () => rede.manda({ t: 'comeca' }); const sai = () => { rede.sai(); abre(); }; $('salaSai').onclick = sai;

  return {
    rede, abre, sai, mostraSala,
    /* a página recarregou no meio: volta para a mesma vaga */
    async retorna(codigo, ficha) { J.fundo(cfg.jogo, cfg.mapa); $('onNome').value ||= guarda.le('nome', ''); vai('online'); recado('onEstado', 'Voltando para a sala...'); if (await rede.conecta() && onde === 'online') { rede.retoma(codigo, ficha); rede.manda({ t: 'volta', codigo, ficha }); } }, larga() { onde = ''; rede.sala && rede.sai(); rede.desliga(); },
    /* Esc ou B */
    volta(id) { if (id === 'online') { J.inicio(); return true; } if (id === 'salaCria' || id === 'salaEntra') { abre(); return true; } if (id === 'sala') { sai(); return true; } return false; },
    tecla(e, id) { if (id === 'sala' && e.code === 'KeyR' && !e.repeat) { pronto(); return true; } return false; },
    pad(novo, id) { if (id === 'sala' && (novo(2) || novo(9))) { pronto(); return true; } return false; }
  };
}
