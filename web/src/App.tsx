import { useEffect, useState, type FormEvent } from 'react';
import { api, formatCentsToBRL, parseBRLToCents, type User, type WalletData } from './services/api';
import './App.css';
import { isReadable } from 'node:stream';

export function App(){
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('@wallet:token'));
  const [user,setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('@wallet:user');
    return saved ? JSON.parse(saved) : null;
  });

  const [isrRegistering,setIsRegistering] useState(false);
  const [name,setName] = useState('');
  const [email,setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [wallet,setWallet] = useState<WalletData | null>(null);
  const [deposit,setdeposit] = useState('');
  const [receiverEmail,setReceiverEmail] = useState('');  
  const [transferValue,setTransferValue] = useState('');

  const [loading,setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function clearFeedback(){
    setError(null);
    setSuccess(null);
  }

  async function loadWallet(currentToken: string){
    try{
      const data = await api.getWallet(currentToken);
      setWallet(data);
    }catch (err){
      if(err instanceof Error && err.message.toLowerCase().includes('token')){
        handleLogout();
      }else{
        setError(err instanceof Error && err.message ) : 'Erro ao carregar a carteira');
      }
    }
  }

  userEffect(() => {
    if(token){
      loadWallet(token);
    }
  }), [token];

  async function handleAuthSubmit(e: FormEvent){
    e.preventDefault();
    clearFeedback();
    setLoading(true);

    try{
      if(isrRegistering){
        await api.register(name,email,password);
        setSuccess('Conta criada com sucesso! Fazendo login...');
      }

      const session = await api.login(email,password);
      localStorage.setItem('@wallettoken',session.token);
      localStorage.setItem('@wallet:user', JSON.stringify(session.user));
      setToken(session.token);
      setUser(session.user);
      setName('');
      setPassword('');
    }catch (err){
      setError(err instanceof Error ? err.message : 'Falha na autentificação');
    }finally{
      setLoading(false);
    }
  }

  async function handleLogout(){
    localStorage.removeItem('@wallet:token');
    localStorage.removeItem('@wallet:user');
    setToken(null);
    setUser(null);
    setWallet(null);
    clearFeedback();
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    
    try{
      const data = await api.login(email, password);
      localStorage.setItem('wallet:token',data.token);
      setToken(data.token);
    }catch(err){
      if(err instanceof Error){
        setError(err.message);
      }
    }
  }

  if(token){
    return(
      <div>
        <h1>Logado com Sucesso</h1>
        <p>Token JWT salvo no navegador.</p>
        <button onClick ={() => setToken(null)}>Sair</button>
      </div>
    );
  }

  return(
    <div>
      <h1>Entrar na Carteira</h1>

      {error && <p style={{ color: 'red' }}>{error}</p>}

      <form onSubmit={handleLogin}>
        <div>
          <label>Email:</label>
          <input 
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div>
        <label>Senha?</label>
        <input 
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          />
        </div>

        <button type="submit">Entrar</button>
      </form>
    </div>
  );
}

export default App;