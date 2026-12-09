const API_URL = 'http://localhost:3333';

export interface User{
    id: string;
    name: string;
    email: string;
}

export interface Transaction{
    id: string;
    amount: number;
    type: 'DEPOSIT' | 'TRANSFER';
    senderWalletId: string | null;
    receiverWalletId: string;
    createdAt: string;
}

export interface WalletData{
    id: string;
    balance: number;
    userId: string;
    updatedAt: string;
    sentTransactions: Transaction[];
    receivedTransactions: Transaction[];
}

export function formatCentsToBRL(cents:number): string {
    return (cents/100).toLocaleString('pt-BR',{
        style: 'currency',
        currency: 'BRL',
    });
}

export function parseBRLToCents(valueStr: string): number {
    const normalized = valueStr.replace(',','.').trim();
    const parsed = Number(normalized);
    if(Number.isNaN(parsed) || parsed <= 0) return 0;
    return Math.round(parsed*100);
}

async function handleResponse<T>(response: Response): Promise<T>{
    const data = await response.json();
    if(!response.ok){
        throw new Error(data.message || 'Erro ao comunicar com servidor');
    }
    return data as T;
}

export const api = {
    async register(name: string, email: string, password: string){
        const res = await fetch(`${API_URL}/users`,{
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({name,email,password}),
        });
        return handleResponse<{id:string;name:string;email:string}>(res);
    },

    async login(email: string, password: string){
        const res = await fetch(`${API_URL}/sessions`,{
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({email,password}),
        });
        return handleResponse<{token:string;user:User}>(res);
    },

    async getWallet(token: string){
        const res = await fetch(`${API_URL}/wallet`, {
            headers: { Authorization: `Bearer ${token}`},
        });
        return handleResponse<WalletData>(res);
    },

    async deposit(token:string, amountInCents: number){
        const res = await fetch(`${API_URL}/wallet/deposit`,{
            method: 'POST',
            headers: {
                'Constent-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({amount: amountInCents}),
        });
        return handleResponse<{balance:number;transaction: Transaction}>(res);
    },

    async transfer(token:string,receiverEmail:string,amountInCents:number){
        const res = await fetch(`${API_URL}/wallet/transfer`, {
            method: 'POST',
            headers: {
                'Constent-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({receiverEmail,amount:amountInCents}),
        });
        return handleResponse<{newBalnce: number; transaction:Transaction}>(res);
    },
};