import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { verifyJwt } from '../middlewares/auth.js';

export async function walletRoutes(app: FastifyInstance) {
    app.addHook('preHandler',verifyJwt);

    app.get('/wallet',async(request,reply) => {
        const wallet = await prisma.wallet.findUnique({
            where:{userId:request.userId },
            include:{
                sentTransactions:{
                    orderBy:{ createdAt: 'desc'},
                    take: 10,
                },
                receivedTransactions:{
                    orderBy:{ createdAt: 'desc'},
                    take:10,
                },
            },
        });

        if(!wallet){
            return reply.status(404).send({message: 'Carteira nao encontrada'});
        }
        
        return reply.status(200).send(wallet);
    });

    app.post('/wallet/deposit',async(request,reply) => {
        const depositSchema = z.object({
            amount: z.number().int().positive('O valor do deposito deve ser positivo em centavos'),
        });

        const parsed = depositSchema.safeParse(request.body);

        if(!parsed.success){
            return reply.status(400).send({
                message: 'Dados invalidos',
                error: z.flattenError(parsed.error).fieldErrors
            });
        }
        const {amount} = parsed.data;

        const wallet = await prisma.wallet.findUnique({
            where: {userId: request.userId},
        });

        if(!wallet){
            return reply.status(404).send({message: 'Carteira nao encontrada.'});
        }

        const [updatedWallet, transaction] = await prisma.$transaction([
            prisma.wallet.update({
                where: { id: wallet.id},
                data: {balance: { increment: amount } },
            }),
            prisma.transaction.create({
                data: {
                    amount,
                    type: 'DEPOSIT',
                    receiverWalletId: wallet.id,
                },
            }),
        ]);
        return reply.status(200).send({
            balance: updatedWallet.balance,
            transaction,
        });
    });

    app.post('/wallet/transfer',async(request,reply)=>{
        const transferSchema = z.object({
            receiverEmail: z.email('Email  do destinatario invalido'),
            amount: z.number().int().positive('O valor da transferencia deve ser um inteiro positivo em centavos'),
        });

        const parsed = transferSchema.safeParse(request.body);

        if(!parsed.success){
            return reply.status(400).send({
                message: 'Dados invalidos',
                erros: z.flattenError(parsed.error).fieldErrors,
            });
        }

        const  { receiverEmail, amount }  = parsed.data;

        try{
            const result = await prisma.$transaction(async (tx) =>{
                const senderWallet = await tx.wallet.findUnique({
                    where: {userId: request.userId},
                    include: { user: true},
                });

                if(!senderWallet){
                    throw new Error('WALLET_NOT_FOUND');
                }

                if(senderWallet.user.email === receiverEmail){
                    throw Error('SELF_TRANSFER');
                }

                if(senderWallet.balance < amount) {
                    throw Error('INSUFFICIENT_FUNDS');
                }

                const receiverUser = await tx.user.findUnique({
                    where: {email: receiverEmail},
                    include: { wallet: true},
                });

                if(!receiverUser || ! receiverUser.wallet){
                    throw Error('RECEIVER_NOT_FOUND');
                }

                const updatedSender = await tx.wallet.update({
                    where:{id: senderWallet.id},
                    data:{ balance:{decrement:amount} },
                });

                await tx.wallet.update({
                    where:{id: receiverUser.wallet.id},
                    data:{balance: {increment: amount} },
                });

                const transaction = await tx.transaction.create({
                    data:{
                        amount,
                        type: 'TRANSFER',
                        senderWalletId: senderWallet.id,
                        receiverWalletId: receiverUser.wallet.id,
                    },
                });

                return{
                    newBalance: updatedSender.balance,
                    transaction,
                };
            });
            
            return reply.status(200).send(result);
        }catch(err){
            if(err instanceof Error){
                if(err.message === 'SELF_TRANSFER'){
                    return reply.status(400).send({message:'Nao é possivel transferir para si mesmo'});
                }
                if(err.message === 'INSUFFICIENT_FUNDS'){
                    return reply.status(400).send({message: 'Saldo insuficiente'});
                }
                if(err.message === 'RECEIVER_NOT_FOUND'){
                    return reply.status(404).send({message: 'Destinatario nao encontrado'});
                }
            }
            throw err;
        }
    });
}