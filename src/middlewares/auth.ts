import type { FastifyReply, FastifyRequest } from 'fastify';
import jwt from 'jsonwebtoken';

interface tokenPayload{
    sub: string;
}

export async function verifyJwt(request: FastifyRequest, reply: FastifyReply){
    const authHeader = request.headers.authorization;
    if(!authHeader){
        return reply.status(401).send({message: 'Token de autentificacao nao fornecido'});
    }

    const [scheme,token] = authHeader.split(' ');
    if(scheme !== 'Bearer' || !token){
        return reply.status(401).send({message: 'Formato de token invalido'});
    }

    const secret = process.env.JWT_SECRET;
    if(!secret){
        throw new Error('JWT_SECRET nao configurado no .env');
    }

    try{
        const decoded = jwt.verify(token,secret) as tokenPayload;
        request.userId = decoded.sub;
    }catch{
        return reply.status(401).send({message: 'Token invalido ou expirado.'});
    }
}