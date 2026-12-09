import bcrypt from "bcryptjs";
import type { FastifyInstance } from "fastify";
import { z } from 'zod';
import { prisma } from "../lib/prisma.js";
import jwt from 'jsonwebtoken';
import { error } from "node:console";

export async function authRoutes(app: FastifyInstance){
    app.post('/users', async (request,reply) => {
        const createUserSchema = z.object({
            name: z.string().min(2,'O nome deve ter pelo menos 2 caracteres'),
            email: z.email('Email invalido'),
            password: z.string().min(6,'A senha deve ter no minimo 6 caracteres'),
        });

        const parsed = createUserSchema.safeParse(request.body);

        if(!parsed.success){
            return reply.status(400).send({
                message: 'Dados invalidos',
                errors: z.flattenError(parsed.error).fieldErrors,
            });
        }

        const {name,email,password} = parsed.data;

        const userExists = await prisma.user.findUnique({
            where:{ email},
        });

        if(userExists){
            return reply.status(409).send({ message: 'Este ja esta cadastrado'});
        }

        const passwordHash =  await bcrypt.hash(password,10);

        const user = await prisma.user.create({
            data:{
                name,
                email,
                passwordHash,
                wallet: {
                    create: {
                        balance: 0,
                    },
                },
            },
            select:{
                id: true,
                name: true,
                email: true,
                createdAt: true,
                wallet:{
                    select:{
                        id:true,
                        balance: true,
                    },
                },
            },
        });

        return reply.status(201).send(user);
    });
    app.post('/sessions', async (request,reply)=>{
        const loginSchema = z.object({
            email: z.email('Email invalido'),
            password: z.string().min(1,'Senha obrigatoria'),
        });
        
        const parsed = loginSchema.safeParse(request.body);

        if(!parsed.success){
            return reply.status(400).send({
                message: 'Dados invalidos',
                erros: z.flattenError(parsed.error).fieldErrors,
            });
        }

        const { email,password} = parsed.data;

        const user = await prisma.user.findUnique({
            where:{ email },
        });

        if(!user){
            return reply.status(401).send({message: 'Credenciais invalidas'});
        }
        const passwordMatches = await bcrypt.compare(password,user.passwordHash);

        if(!passwordMatches){
            return reply.status(401).send({message:'Credenciais invalidas'});
        }

        const secret = process.env.JWT_SECRET;

        if(!secret){
            throw new Error('JWT_SECRET nao configurado no .env');
        }

        const token = jwt.sign(
            { sub: user.id },
            secret,
            { expiresIn: '1d'}
        );

        return reply.status(200).send({
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
            },
        });
    });
}