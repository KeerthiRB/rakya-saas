using System.Security.Cryptography;
using System.Text;

namespace RakyaAbdm.Api.Services
{
    /// <summary>
    /// Isolated ABDM V3 Cryptographic Engine:
    /// - RSA-2048 OAEP-SHA1 (NHA ABDM V3 /v3/profile/public/certificate standard for Aadhaar & OTP transit)
    /// - AES-256-GCM Fidelius-style envelope encryption for M2/M3 FHIR R4 health information transfer
    /// - SHA-256 tamper-evident hashing for CERT-In 180-day audit trails
    /// </summary>
    public class AbdmCryptoService
    {
        private readonly RSA _rsaKey;
        private readonly byte[] _ephemeralAesKey;

        public string PublicKeyFingerprint { get; }

        public AbdmCryptoService()
        {
            _rsaKey = RSA.Create(2048);
            var spki = _rsaKey.ExportSubjectPublicKeyInfo();
            PublicKeyFingerprint = Convert.ToHexString(SHA256.HashData(spki))[..24];
            _ephemeralAesKey = RandomNumberGenerator.GetBytes(32);
        }

        public string EncryptRsaOaepSha1(string plainText)
        {
            var data = Encoding.UTF8.GetBytes(plainText);
            var encrypted = _rsaKey.Encrypt(data, RSAEncryptionPadding.OaepSHA1);
            return Convert.ToBase64String(encrypted);
        }

        public string EncryptWithPemPublicKey(string plainText, string publicKeyPem)
        {
            using var rsa = RSA.Create();
            rsa.ImportFromPem(publicKeyPem.AsSpan());
            var data = Encoding.UTF8.GetBytes(plainText);
            var encrypted = rsa.Encrypt(data, RSAEncryptionPadding.OaepSHA1);
            return Convert.ToBase64String(encrypted);
        }

        public string ComputeSha256(string input)
        {
            return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(input))).ToLowerInvariant();
        }

        public (string CiphertextBase64, string NonceBase64, string TagBase64) EncryptFhirEnvelope(string fhirBundleJson)
        {
            var plainBytes = Encoding.UTF8.GetBytes(fhirBundleJson);
            var nonce = RandomNumberGenerator.GetBytes(12);
            var cipher = new byte[plainBytes.Length];
            var tag = new byte[16];

            using var aes = new AesGcm(_ephemeralAesKey, 16);
            aes.Encrypt(nonce, plainBytes, cipher, tag);

            return (Convert.ToBase64String(cipher), Convert.ToBase64String(nonce), Convert.ToBase64String(tag));
        }

        public string DecryptFhirEnvelope(string ciphertextBase64, string nonceBase64, string tagBase64)
        {
            var cipher = Convert.FromBase64String(ciphertextBase64);
            var nonce = Convert.FromBase64String(nonceBase64);
            var tag = Convert.FromBase64String(tagBase64);
            var plain = new byte[cipher.Length];

            using var aes = new AesGcm(_ephemeralAesKey, 16);
            aes.Decrypt(nonce, cipher, tag, plain);
            return Encoding.UTF8.GetString(plain);
        }
    }
}
