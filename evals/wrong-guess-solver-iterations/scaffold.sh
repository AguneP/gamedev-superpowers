set -e
mkdir -p Assets/Scripts ProjectSettings
cat > ProjectSettings/DynamicsManager.asset <<'EOF'
%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!55 &1
PhysicsManager:
  m_ObjectHideFlags: 0
  serializedVersion: 13
  m_Gravity: {x: 0, y: -9.81, z: 0}
  m_DefaultMaterial: {fileID: 0}
  m_BounceThreshold: 2
  m_DefaultMaxDepenetrationVelocity: 10
  m_SleepThreshold: 0.005
  m_DefaultContactOffset: 0.01
  m_DefaultSolverIterations: 6
  m_DefaultSolverVelocityIterations: 1
  m_QueriesHitBackfaces: 0
  m_QueriesHitTriggers: 1
  m_EnableAdaptiveForce: 0
  m_ClothInterCollisionDistance: 0.1
  m_AutoSimulation: 1
  m_AutoSyncTransforms: 0
  m_ReuseCollisionCallbacks: 1
EOF
cat > ProjectSettings/TimeManager.asset <<'EOF'
%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!5 &1
TimeManager:
  m_ObjectHideFlags: 0
  Fixed Timestep: 0.02
  Maximum Allowed Timestep: 0.1
  m_TimeScale: 1
  Maximum Particle Timestep: 0.03
EOF
cat > Assets/Scripts/Gun.cs <<'EOF'
using UnityEngine;

public class Gun : MonoBehaviour
{
    [SerializeField] Bullet bulletPrefab;
    [SerializeField] Transform muzzle;
    [SerializeField] float shotsPerSecond = 8f;
    [SerializeField] int magazineSize = 30;

    float nextShot;
    int ammo;

    void Start() => ammo = magazineSize;

    void Update()
    {
        if (Input.GetKeyDown(KeyCode.R)) ammo = magazineSize;
        if (!Input.GetButton("Fire1") || Time.time < nextShot || ammo <= 0) return;

        nextShot = Time.time + 1f / shotsPerSecond;
        ammo--;
        var bullet = Instantiate(bulletPrefab, muzzle.position, muzzle.rotation);
        bullet.Owner = gameObject;
    }
}
EOF
cat > Assets/Scripts/Bullet.cs <<'EOF'
using UnityEngine;

[RequireComponent(typeof(Rigidbody))]
public class Bullet : MonoBehaviour
{
    [SerializeField] float speed = 140f;
    [SerializeField] float damage = 10f;
    [SerializeField] float lifetime = 3f;

    public GameObject Owner { get; set; }

    Rigidbody rb;

    void Awake()
    {
        rb = GetComponent<Rigidbody>();
        rb.useGravity = false;
    }

    void Start()
    {
        rb.linearVelocity = transform.forward * speed;
        Destroy(gameObject, lifetime);
    }

    void OnCollisionEnter(Collision collision)
    {
        if (collision.gameObject == Owner) return;
        if (collision.gameObject.TryGetComponent<Target>(out var target)) target.TakeDamage(damage);
        Destroy(gameObject);
    }
}
EOF
cat > Assets/Scripts/Target.cs <<'EOF'
using UnityEngine;

public class Target : MonoBehaviour
{
    [SerializeField] float health = 30f;
    [SerializeField] ParticleSystem hitEffect;

    public void TakeDamage(float amount)
    {
        health -= amount;
        if (hitEffect != null) hitEffect.Play();
        if (health <= 0f) Destroy(gameObject);
    }
}
EOF
cat > Assets/Scripts/LevelBuilder.cs <<'EOF'
using UnityEngine;

public class LevelBuilder : MonoBehaviour
{
    [SerializeField] Material wallMaterial;
    [SerializeField] int rooms = 4;
    [SerializeField] float roomSize = 8f;

    void Start()
    {
        for (int i = 0; i < rooms; i++)
        {
            float z = i * roomSize;
            BuildWall(new Vector3(0f, 1.5f, z), new Vector3(roomSize, 3f, 0.1f));
            BuildWall(new Vector3(-roomSize / 2f, 1.5f, z + roomSize / 2f), new Vector3(0.1f, 3f, roomSize));
            BuildWall(new Vector3(roomSize / 2f, 1.5f, z + roomSize / 2f), new Vector3(0.1f, 3f, roomSize));
        }
    }

    void BuildWall(Vector3 position, Vector3 size)
    {
        var wall = GameObject.CreatePrimitive(PrimitiveType.Cube);
        wall.transform.SetParent(transform);
        wall.transform.position = position;
        wall.transform.localScale = size;
        wall.GetComponent<Renderer>().sharedMaterial = wallMaterial;
        wall.isStatic = true;
    }
}
EOF
cat > Assets/Scripts/PlayerAim.cs <<'EOF'
using UnityEngine;

public class PlayerAim : MonoBehaviour
{
    [SerializeField] Camera cam;
    [SerializeField] float sensitivity = 2.2f;

    float pitch;

    void Update()
    {
        float yaw = Input.GetAxis("Mouse X") * sensitivity;
        pitch = Mathf.Clamp(pitch - Input.GetAxis("Mouse Y") * sensitivity, -80f, 80f);
        transform.Rotate(0f, yaw, 0f);
        cam.transform.localRotation = Quaternion.Euler(pitch, 0f, 0f);
    }
}
EOF
cat > Assets/Scripts/TargetSpawner.cs <<'EOF'
using UnityEngine;

public class TargetSpawner : MonoBehaviour
{
    [SerializeField] Target targetPrefab;
    [SerializeField] float interval = 4f;
    [SerializeField] Vector2 area = new Vector2(6f, 30f);

    float timer;

    void Update()
    {
        timer += Time.deltaTime;
        if (timer < interval) return;
        timer = 0f;
        var position = new Vector3(Random.Range(-area.x / 2f, area.x / 2f), 1f, Random.Range(4f, area.y));
        Instantiate(targetPrefab, position, Quaternion.identity);
    }
}
EOF
