import 'dotenv/config';
import Fastify from 'fastify';
import { authRoutes } from './routes/auth.routes.js';
import { walletRoutes } from './routes/wallet.routes.js';

const app = Fastify({logger: true});

app.get('/health', async() => {
    return { status: 'ok',message: 'Wallet Transfer API rodando!' };
});

app.register(authRoutes);
app.register(walletRoutes);

app.listen({port: 3333},(err, addres) => {
    if(err){
        app.log.error(err);
        process.exit(1);
    }
    console.log(`Servidor rodando em ${addres}`);
});