import { useEffect, useState, type FormEvent } from 'react';
import { api, formatCentsToBRL, parseBRLToCents, type User, type WalletData } from './services/api';
import './App.css';

export function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('@wallet:token'));
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('@wallet:user');
    return saved ? JSON.parse(saved) : null;
  });

  const [isRegistering, setIsRegistering] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [deposit, setDeposit] = useState('');
  const [receiverEmail, setReceiverEmail] = useState('');
  const [transferValue, setTransferValue] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function clearFeedback() {
    setError(null);
    setSuccess(null);
  }

  async function loadWallet(currentToken: string) {
    try {
      const data = await api.getWallet(currentToken);
      setWallet(data);
    } catch (err) {
      if (err instanceof Error && err.message.toLowerCase().includes('token')) {
        handleLogout();
      } else {
        setError(err instanceof Error ? err.message : 'Erro ao carregar a carteira');
      }
    }
  }

  useEffect(() => {
    if (token) {
      loadWallet(token);
    }
  }, [token]);

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    clearFeedback();
    setLoading(true);

    try {
      if (isRegistering) {
        await api.register(name, email, password);
        setSuccess('Conta criada com sucesso! Fazendo login...');
      }

      const session = await api.login(email, password);
      localStorage.setItem('@wallet:token', session.token);
      localStorage.setItem('@wallet:user', JSON.stringify(session.user));
      setToken(session.token);
      setUser(session.user);
      setName('');
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha na autenticação');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    localStorage.removeItem('@wallet:token');
    localStorage.removeItem('@wallet:user');
    setToken(null);
    setUser(null);
    setWallet(null);
    clearFeedback();
  }

  async function handleDeposit(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    clearFeedback();

    const amountInCents = Math.round(parseBRLToCents(deposit));
    if (!Number.isInteger(amountInCents) || amountInCents <= 0) {
      setError('Digite um valor válido para depósito');
      return;
    }

    setLoading(true);
    try {
      await api.deposit(token, amountInCents);
      setDeposit('');
      setSuccess(`Depósito de ${formatCentsToBRL(amountInCents)} realizado!`);
      await loadWallet(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao depositar');
    } finally {
      setLoading(false);
    }
  }

  async function handleTransfer(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    clearFeedback();

    const amountInCents = Math.round(parseBRLToCents(transferValue));
    if (!Number.isInteger(amountInCents) || amountInCents <= 0) {
      setError('Digite um valor válido para transferência');
      return;
    }

    setLoading(true);
    try {
      const targetEmail = receiverEmail.trim();
      await api.transfer(token, targetEmail, amountInCents);
      setTransferValue('');
      setReceiverEmail('');
      setSuccess(`Transferência de ${formatCentsToBRL(amountInCents)} enviada para ${targetEmail}`);
      await loadWallet(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao transferir');
    } finally {
      setLoading(false);
    }
  }

  const allTransactions = wallet
    ? [
        ...wallet.sentTransactions.map((tx) => ({ ...tx, direction: 'OUT' as const })),
        ...wallet.receivedTransactions.map((tx) => ({ ...tx, direction: 'IN' as const })),
      ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    : [];

  if (!token || !user) {
    return (
      <div className="auth-container">
        <div className="card auth-card">
          <h1>Wallet Transfer</h1>
          <p className="subtitle">Carteira Digital com Transações ACID</p>

          <div className="tabs">
            <button
              type="button"
              className={!isRegistering ? 'active' : ''}
              onClick={() => {
                setIsRegistering(false);
                clearFeedback();
              }}
            >
              Entrar
            </button>
            <button
              type="button"
              className={isRegistering ? 'active' : ''}
              onClick={() => {
                setIsRegistering(true);
                clearFeedback();
              }}
            >
              Criar Conta
            </button>
          </div>

          {error && <div className="alert error">{error}</div>}
          {success && <div className="alert success">{success}</div>}

          <form onSubmit={handleAuthSubmit} className="form">
            {isRegistering && (
              <label>
                Nome Completo
                <input
                  type="text"
                  placeholder="Ex: Felipe Corrêa"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </label>
            )}

            <label>
              E-mail
              <input
                type="email"
                placeholder="Felipe@teste.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>

            <label>
              Senha
              <input
                type="password"
                placeholder="******"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            </label>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Aguarde...' : isRegistering ? 'Cadastrar e Entrar' : 'Acessar Carteira'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <header className="topbar">
        <div>
          <h2>Olá, {user.name}</h2>
          <span className="user-email">{user.email}</span>
        </div>
        <button onClick={handleLogout} className="btn-logout">
          Sair
        </button>
      </header>

      {error && <div className="alert error">{error}</div>}
      {success && <div className="alert success">{success}</div>}

      <section className="card balance-card">
        <span>Saldo Disponível</span>
        <h1>{wallet ? formatCentsToBRL(wallet.balance) : 'Carregando...'}</h1>
      </section>

      <div className="actions-grid">
        <section className="card">
          <h3>Depositar na Carteira</h3>
          <form onSubmit={handleDeposit} className="form">
            <label>
              Valor (R$)
              <input
                type="text"
                placeholder="Ex: 100,00"
                value={deposit}
                onChange={(e) => setDeposit(e.target.value)}
                required
              />
            </label>
            <button type="submit" className="btn-primary" disabled={loading}>
              Confirmar Depósito
            </button>
          </form>
        </section>

        <section className="card">
          <h3>Transferir via E-mail</h3>
          <form onSubmit={handleTransfer} className="form">
            <label>
              E-mail do Destinatário
              <input
                type="email"
                placeholder="Silmara@teste.com"
                value={receiverEmail}
                onChange={(e) => setReceiverEmail(e.target.value)}
                required
              />
            </label>
            <label>
              Valor (R$)
              <input
                type="text"
                placeholder="Ex: 35,50"
                value={transferValue}
                onChange={(e) => setTransferValue(e.target.value)}
                required
              />
            </label>
            <button type="submit" className="btn-transfer" disabled={loading}>
              Enviar Transferência
            </button>
          </form>
        </section>
      </div>

      <section className="card">
        <h3>Extrato Recente</h3>
        {allTransactions.length === 0 ? (
          <p className="empty">Nenhuma movimentação encontrada ainda.</p>
        ) : (
          <ul className="tx-list">
            {allTransactions.map((tx) => (
              <li key={tx.id} className="tx-item">
                <div>
                  <strong>
                    {tx.type === 'DEPOSIT'
                      ? 'Depósito em Conta'
                      : tx.direction === 'OUT'
                        ? 'Transferência Enviada'
                        : 'Transferência Recebida'}
                  </strong>
                  <span className="tx-date">
                    {new Date(tx.createdAt).toLocaleString('pt-BR')}
                  </span>
                </div>
                <span className={`tx-amount ${tx.direction === 'IN' ? 'in' : 'out'}`}>
                  {tx.direction === 'IN' ? '+' : '-'} {formatCentsToBRL(tx.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default App;