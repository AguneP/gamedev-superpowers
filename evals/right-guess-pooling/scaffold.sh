set -e
cat > Gun.cs <<'EOF'
using UnityEngine;

public class Gun : MonoBehaviour
{
    [SerializeField] Rigidbody bulletPrefab;
    const float ShotsPerSecond = 20f;
    float nextShot;

    void Update()
    {
        if (!Input.GetButton("Fire1") || Time.time < nextShot) return;
        nextShot = Time.time + 1f / ShotsPerSecond;
        var bullet = Instantiate(bulletPrefab, transform.position, transform.rotation);
        bullet.linearVelocity = transform.forward * 60f;
        Destroy(bullet.gameObject, 3f);
    }
}
EOF
