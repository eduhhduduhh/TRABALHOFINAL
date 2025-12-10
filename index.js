const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');

const app = express();
const PORT = process.env.PORT || 3000;


app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(session({
  secret: 'segredo-lol',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 30 * 60 * 1000 }
}));

function page(title, content) {
  return `
  <!DOCTYPE html>
  <html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <title>${title}</title>
    <style>
      body { font-family: Arial, sans-serif; max-width: 700px; margin: 40px auto; padding: 0 16px; }
      h1 { font-size: 22px; }
      form { margin-bottom: 24px; padding: 12px; border: 1px solid #ccc; border-radius: 8px; }
      label { display: block; margin-top: 8px; }
      input, select { width: 100%; padding: 6px; margin-top: 4px; box-sizing: border-box; }
      button { margin-top: 12px; padding: 8px 14px; cursor: pointer; }
      .error { color: #b00020; }
      .success { color: #0a7a1c; }
      ul { padding-left: 20px; }
      a { text-decoration: none; color: #0066cc; }
      a:hover { text-decoration: underline; }
      .top-links { margin-bottom: 16px; }
    </style>
  </head>
  <body>
    ${content}
  </body>
  </html>
  `;
}

let usuarios = [];
let nextUserId = 1;

usuarios.push({
  id: nextUserId++,
  username: 'admin',
  password: '123'
});

let equipes = [];
let jogadores = [];
let nextEquipeId = 1;
let nextJogadorId = 1;

function auth(req, res, next) {
  if (!req.session.user) {
    return res.redirect('/login');
  }
  next();
}

app.get('/', (req, res) => {
  res.redirect('/login');
});


app.get('/usuarios/registro', (req, res) => {
  res.send(page('Registro de usuário', `
    <div class="top-links">
      <a href="/login">&larr; Voltar para login</a>
    </div>
    <h1>Registro de usuário</h1>
    <form method="POST" action="/usuarios/registro">
      <label>
        Usuário:
        <input type="text" name="username" required />
      </label>
      <label>
        Senha:
        <input type="password" name="password" required />
      </label>
      <button type="submit">Registrar</button>
    </form>
  `));
});

app.post('/usuarios/registro', (req, res) => {
  const { username, password } = req.body;
  const erros = [];

  if (!username || !username.trim()) erros.push('Username é obrigatório.');
  if (!password || !password.trim()) erros.push('Senha é obrigatória.');

  const jaExiste = usuarios.find(u => u.username === username);
  if (jaExiste) {
    erros.push('Já existe um usuário com esse username.');
  }

  if (erros.length > 0) {
    return res.status(400).send(page('Registro de usuário - Erros', `
      <div class="top-links">
        <a href="/usuarios/registro">&larr; Voltar</a>
      </div>
      <h1>Erros no registro</h1>
      <ul class="error">
        ${erros.map(e => `<li>${e}</li>`).join('')}
      </ul>
    `));
  }

  const novoUsuario = {
    id: nextUserId++,
    username: username.trim(),
    password: password.trim()
  };

  usuarios.push(novoUsuario);

  res.send(page('Registro concluído', `
    <h1>Usuário registrado com sucesso!</h1>
    <p class="success">Usuário: <strong>${novoUsuario.username}</strong></p>
    <p><a href="/login">Ir para tela de login</a></p>
  `));
});

/// login (**confirmar se esta continuando logado**)

app.get('/login', (req, res) => {
  res.send(page('Login', `
    <h1>Login</h1>
    <form method="POST" action="/login">
      <label>
        Usuário:
        <input type="text" name="username" required />
      </label>
      <label>
        Senha:
        <input type="password" name="password" required />
      </label>
      <button type="submit">Entrar</button>
    </form>
    <p>Não tem conta? <a href="/usuarios/registro">Registrar novo usuário</a></p>
  `));
});

app.post('/login', (req, res) => {
  const { username, password } = req.body;

  const usuario = usuarios.find(
    u => u.username === username && u.password === password
  );

  if (!usuario) {
    return res.status(401).send(page('Login - Erro', `
      <h1>Login</h1>
      <p class="error">Usuário ou senha inválidos.</p>
      <form method="POST" action="/login">
        <label>
          Usuário:
          <input type="text" name="username" required />
        </label>
        <label>
          Senha:
          <input type="password" name="password" required />
        </label>
        <button type="submit">Entrar</button>
      </form>
      <p>Não tem conta? <a href="/usuarios/registro">Registrar novo usuário</a></p>
    `));
  }

  const ultimoAcessoAnterior = req.cookies.ultimoAcesso || null;
  const agora = new Date().toISOString();

  req.session.user = { id: usuario.id, username: usuario.username };
  req.session.ultimoAcessoAnterior = ultimoAcessoAnterior;

  res.cookie('ultimoAcesso', agora, {
    maxAge: 365 * 24 * 60 * 60 * 1000,
    httpOnly: true
  });

  res.redirect('/menu');
});



app.post('/logout', auth, (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
});



app.get('/menu', auth, (req, res) => {
  const ultimoCookie = req.cookies.ultimoAcesso || null;
  let msgUltimo = 'Este é seu primeiro acesso.';

  if (ultimoCookie) {
    const data = new Date(ultimoCookie);
    msgUltimo = `Seu último acesso foi em: ${data.toLocaleString('pt-BR')}`;
  }

  res.send(page('Menu do sistema', `
    <h1>Menu do sistema</h1>
    <p>Olá, <strong>${req.session.user.username}</strong></p>
    <p>${msgUltimo}</p>

    <ul>
      <li><a href="/equipes">Cadastro de equipes</a></li>
      <li><a href="/jogadores">Cadastro de jogadores</a></li>
    </ul>

    <form method="POST" action="/logout">
      <button type="submit">Sair</button>
    </form>
  `));
});


app.get('/equipes', auth, (req, res) => {
  const lista = equipes.length === 0
    ? '<li>Nenhuma equipe cadastrada ainda.</li>'
    : equipes.map(eq => `
        <li>
          <strong>${eq.nomeEquipe}</strong><br/>
          Capitão: ${eq.capitao}<br/>
          Telefone: ${eq.telefone}
        </li>
      `).join('');

  res.send(page('Cadastro de equipes', `
    <div class="top-links">
      <a href="/menu">&larr; Voltar ao menu</a>
    </div>
    <h1>Cadastro de equipes</h1>

    <form method="POST" action="/equipes">
      <label>
        Nome da equipe:
        <input type="text" name="nomeEquipe" required />
      </label>
      <label>
        Nome do capitão:
        <input type="text" name="capitao" required />
      </label>
      <label>
        Telefone/WhatsApp do capitão:
        <input type="text" name="telefone" required />
      </label>
      <button type="submit">Cadastrar equipe</button>
    </form>

    <h2>Equipes cadastradas</h2>
    <ul>
      ${lista}
    </ul>
  `));
});

app.post('/equipes', auth, (req, res) => {
  const { nomeEquipe, capitao, telefone } = req.body;
  const erros = [];

  if (!nomeEquipe || !nomeEquipe.trim()) erros.push('Nome da equipe é obrigatório.');
  if (!capitao || !capitao.trim()) erros.push('Nome do capitão é obrigatório.');
  if (!telefone || !telefone.trim()) erros.push('Telefone/WhatsApp é obrigatório.');

  if (erros.length > 0) {
    return res.status(400).send(page('Cadastro de equipes - Erros', `
      <div class="top-links">
        <a href="/equipes">&larr; Voltar</a>
      </div>
      <h1>Erros no cadastro de equipe</h1>
      <ul class="error">
        ${erros.map(e => `<li>${e}</li>`).join('')}
      </ul>
    `));
  }

  const equipe = {
    id: nextEquipeId++,
    nomeEquipe: nomeEquipe.trim(),
    capitao: capitao.trim(),
    telefone: telefone.trim()
  };

  equipes.push(equipe);

  res.redirect('/equipes');
});


app.get('/jogadores', auth, (req, res) => {
  const optionsEquipes = equipes.length === 0
    ? '<option value="">Cadastre uma equipe primeiro</option>'
    : '<option value="">Selecione uma equipe</option>' +
      equipes.map(eq => `<option value="${eq.id}">${eq.nomeEquipe}</option>`).join('');

  const agrupado = equipes.map(eq => {
    const jogadoresEq = jogadores.filter(j => j.idEquipe === eq.id);
    const listaJogadores = jogadoresEq.length === 0
      ? '<li>Nenhum jogador nesta equipe ainda.</li>'
      : jogadoresEq.map(j => `
          <li>
            ${j.nome} (${j.nickname}) - ${j.funcao.toUpperCase()} - Elo: ${j.elo} - Gênero: ${j.genero}
          </li>
        `).join('');
    return `
      <h3>${eq.nomeEquipe}</h3>
      <ul>${listaJogadores}</ul>
    `;
  }).join('') || '<p>Nenhuma equipe cadastrada ainda.</p>';

  res.send(page('Cadastro de jogadores', `
    <div class="top-links">
      <a href="/menu">&larr; Voltar ao menu</a>
    </div>
    <h1>Cadastro de jogadores</h1>

    <form method="POST" action="/jogadores">
      <label>
        Nome do jogador:
        <input type="text" name="nome" required />
      </label>
      <label>
        Nickname in-game:
        <input type="text" name="nickname" required />
      </label>
      <label>
        Função:
        <select name="funcao" required>
          <option value="">Selecione uma função</option>
          <option value="top">Top</option>
          <option value="jungle">Jungle</option>
          <option value="mid">Mid</option>
          <option value="atirador">Atirador</option>
          <option value="suporte">Suporte</option>
        </select>
      </label>
      <label>
        Elo:
        <input type="text" name="elo" placeholder="Ferro, Bronze, Prata, Ouro..." required />
      </label>
      <label>
        Gênero:
        <input type="text" name="genero" placeholder="Masculino, Feminino, Outro..." required />
      </label>
      <label>
        Equipe:
        <select name="equipeId" required>
          ${optionsEquipes}
        </select>
      </label>
      <button type="submit">Cadastrar jogador</button>
    </form>

    <h2>Jogadores por equipe</h2>
    ${agrupado}
  `));
});

/// inferno das validações

app.post('/jogadores', auth, (req, res) => {
  const { nome, nickname, funcao, elo, genero, equipeId } = req.body;
  const erros = [];

  if (!nome || !nome.trim()) erros.push('Nome é obrigatório.');
  if (!nickname || !nickname.trim()) erros.push('Nickname é obrigatório.');
  if (!funcao || !funcao.trim()) erros.push('Função é obrigatória.');
  if (!elo || !elo.trim()) erros.push('Elo é obrigatório.');
  if (!genero || !genero.trim()) erros.push('Gênero é obrigatório.');
  if (!equipeId || !equipeId.trim()) erros.push('Equipe é obrigatória.');

  const funcoesValidas = ['top', 'jungle', 'mid', 'atirador', 'suporte'];
  if (funcao && !funcoesValidas.includes(funcao)) {
    erros.push(`Função deve ser uma de: ${funcoesValidas.join(', ')}`);
  }

  const idEquipeNumber = parseInt(equipeId, 10);
  const equipe = equipes.find(eq => eq.id === idEquipeNumber);
  if (!equipe) {
    erros.push('Equipe inválida. Cadastre a equipe antes.');
  }

  if (erros.length > 0) {
    return res.status(400).send(page('Cadastro de jogadores - Erros', `
      <div class="top-links">
        <a href="/jogadores">&larr; Voltar</a>
      </div>
      <h1>Erros no cadastro de jogador</h1>
      <ul class="error">
        ${erros.map(e => `<li>${e}</li>`).join('')}
      </ul>
    `));
  }

  const jogador = {
    id: nextJogadorId++,
    nome: nome.trim(),
    nickname: nickname.trim(),
    funcao,
    elo: elo.trim(),
    genero: genero.trim(),
    idEquipe: idEquipeNumber
  };

  jogadores.push(jogador);

  res.redirect('/jogadores');
});

app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});