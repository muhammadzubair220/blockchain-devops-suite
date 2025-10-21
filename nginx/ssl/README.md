# SSL Certificates

This directory should contain SSL certificates for HTTPS support.

## Development

For local development, you can generate self-signed certificates:

```bash
# Generate self-signed certificate
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout nginx/ssl/key.pem \
  -out nginx/ssl/cert.pem \
  -subj "/C=US/ST=State/L=City/O=Organization/CN=localhost"
```

## Production

For production, use certificates from a trusted CA like Let's Encrypt:

```bash
# Using certbot (example)
certbot certonly --standalone -d your-domain.com
cp /etc/letsencrypt/live/your-domain.com/fullchain.pem nginx/ssl/cert.pem
cp /etc/letsencrypt/live/your-domain.com/privkey.pem nginx/ssl/key.pem
```

## Files

- `cert.pem` - SSL certificate
- `key.pem` - Private key
- `dhparam.pem` - Diffie-Hellman parameters (optional, for enhanced security)

## Security Notes

- Never commit actual certificates to version control
- Use proper file permissions (600 for private keys)
- Regularly rotate certificates
- Consider using cert-manager in Kubernetes for automatic certificate management