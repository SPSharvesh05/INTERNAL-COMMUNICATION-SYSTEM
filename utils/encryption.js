const nacl = require('tweetnacl');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// Convert between Base64 and Uint8Array
const encodeBase64 = (data) => {
    return Buffer.from(data).toString('base64');
};

const decodeBase64 = (encoded) => {
    return Buffer.from(encoded, 'base64');
};

// Generate keypair for a user
const generateKeyPair = () => {
    const keypair = nacl.box.keyPair();
    return {
        publicKey: encodeBase64(keypair.publicKey),
        secretKey: encodeBase64(keypair.secretKey)
    };
};

// Encrypt message with recipient's public key
const encryptMessage = (plaintext, recipientPublicKey, senderSecretKey) => {
    try {
        const nonce = nacl.randomBytes(nacl.box.nonceLength);
        const publicKeyUint8 = decodeBase64(recipientPublicKey);
        const secretKeyUint8 = decodeBase64(senderSecretKey);
        
        const plaintextUint8 = Buffer.from(plaintext, 'utf-8');
        
        const encrypted = nacl.box(
            plaintextUint8,
            nonce,
            publicKeyUint8,
            secretKeyUint8
        );
        
        // Combine nonce and encrypted message
        const combined = Buffer.concat([
            Buffer.from(nonce),
            Buffer.from(encrypted)
        ]);
        
        return encodeBase64(combined);
    } catch (error) {
        console.error('Encryption error:', error);
        throw new Error('Failed to encrypt message');
    }
};

// Decrypt message with sender's public key and recipient's secret key
const decryptMessage = (encryptedData, senderPublicKey, recipientSecretKey) => {
    try {
        const combined = decodeBase64(encryptedData);
        
        // Extract nonce (first 24 bytes) and encrypted message
        const nonce = combined.slice(0, nacl.box.nonceLength);
        const ciphertext = combined.slice(nacl.box.nonceLength);
        
        const publicKeyUint8 = decodeBase64(senderPublicKey);
        const secretKeyUint8 = decodeBase64(recipientSecretKey);
        
        const decrypted = nacl.box.open(
            ciphertext,
            nonce,
            publicKeyUint8,
            secretKeyUint8
        );
        
        if (!decrypted) {
            throw new Error('Decryption failed - authentication failed');
        }
        
        return Buffer.from(decrypted).toString('utf-8');
    } catch (error) {
        console.error('Decryption error:', error);
        throw new Error('Failed to decrypt message');
    }
};

// Generate symmetric key for group channels
const generateSymmetricKey = () => {
    return encodeBase64(nacl.randomBytes(nacl.secretbox.keyLength));
};

// Encrypt for channels (symmetric encryption)
const encryptChannelMessage = (plaintext, symmetricKey) => {
    try {
        const nonce = nacl.randomBytes(nacl.secretbox.nonceLength);
        const keyUint8 = decodeBase64(symmetricKey);
        const plaintextUint8 = Buffer.from(plaintext, 'utf-8');
        
        const encrypted = nacl.secretbox(plaintextUint8, nonce, keyUint8);
        
        const combined = Buffer.concat([
            Buffer.from(nonce),
            Buffer.from(encrypted)
        ]);
        
        return encodeBase64(combined);
    } catch (error) {
        console.error('Channel encryption error:', error);
        throw new Error('Failed to encrypt channel message');
    }
};

// Decrypt channel message
const decryptChannelMessage = (encryptedData, symmetricKey) => {
    try {
        const combined = decodeBase64(encryptedData);
        
        const nonce = combined.slice(0, nacl.secretbox.nonceLength);
        const ciphertext = combined.slice(nacl.secretbox.nonceLength);
        
        const keyUint8 = decodeBase64(symmetricKey);
        
        const decrypted = nacl.secretbox.open(ciphertext, nonce, keyUint8);
        
        if (!decrypted) {
            throw new Error('Decryption failed - authentication failed');
        }
        
        return Buffer.from(decrypted).toString('utf-8');
    } catch (error) {
        console.error('Channel decryption error:', error);
        throw new Error('Failed to decrypt channel message');
    }
};

module.exports = {
    generateKeyPair,
    encryptMessage,
    decryptMessage,
    generateSymmetricKey,
    encryptChannelMessage,
    decryptChannelMessage,
    encodeBase64,
    decodeBase64
};
