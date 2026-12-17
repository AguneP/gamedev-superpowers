set -e
mkdir -p Assets/Scripts
cat > Assets/Scripts/PlayerMover.cs <<'EOF'
using UnityEngine;

[RequireComponent(typeof(Rigidbody))]
public class PlayerMover : MonoBehaviour
{
    [SerializeField] float speed = 5f;
    [SerializeField] float turnSpeed = 720f;

    Rigidbody rb;
    Vector3 input;

    void Awake()
    {
        rb = GetComponent<Rigidbody>();
        rb.constraints = RigidbodyConstraints.FreezeRotation;
    }

    void Update()
    {
        input = new Vector3(Input.GetAxisRaw("Horizontal"), 0f, Input.GetAxisRaw("Vertical")).normalized;
        transform.position += input * speed * Time.deltaTime;

        if (input != Vector3.zero)
        {
            var look = Quaternion.LookRotation(input, Vector3.up);
            transform.rotation = Quaternion.RotateTowards(transform.rotation, look, turnSpeed * Time.deltaTime);
        }
    }
}
EOF
cat > Assets/Scripts/Crate.cs <<'EOF'
using UnityEngine;

[RequireComponent(typeof(Rigidbody))]
public class Crate : MonoBehaviour
{
    [SerializeField] float mass = 8f;
    [SerializeField] float drag = 1.5f;
    [SerializeField] AudioSource scrape;

    Rigidbody rb;

    void Awake()
    {
        rb = GetComponent<Rigidbody>();
        rb.mass = mass;
        rb.linearDamping = drag;
        rb.angularDamping = 2f;
    }

    void OnCollisionStay(Collision collision)
    {
        bool sliding = rb.linearVelocity.sqrMagnitude > 0.05f;
        if (sliding && !scrape.isPlaying) scrape.Play();
        if (!sliding && scrape.isPlaying) scrape.Stop();
    }
}
EOF
cat > Assets/Scripts/CameraFollow.cs <<'EOF'
using UnityEngine;

public class CameraFollow : MonoBehaviour
{
    [SerializeField] Transform target;
    [SerializeField] Vector3 offset = new Vector3(0f, 9f, -6f);
    [SerializeField] float smoothTime = 0.12f;

    Vector3 velocity;

    void LateUpdate()
    {
        var wanted = target.position + offset;
        transform.position = Vector3.SmoothDamp(transform.position, wanted, ref velocity, smoothTime);
    }
}
EOF
cat > Assets/Scripts/PressurePlate.cs <<'EOF'
using UnityEngine;
using UnityEngine.Events;

public class PressurePlate : MonoBehaviour
{
    [SerializeField] float requiredMass = 8f;
    [SerializeField] UnityEvent onPressed;
    [SerializeField] UnityEvent onReleased;

    float massOnPlate;
    bool pressed;

    void OnTriggerEnter(Collider other)
    {
        if (other.attachedRigidbody != null) massOnPlate += other.attachedRigidbody.mass;
        Refresh();
    }

    void OnTriggerExit(Collider other)
    {
        if (other.attachedRigidbody != null) massOnPlate -= other.attachedRigidbody.mass;
        Refresh();
    }

    void Refresh()
    {
        bool now = massOnPlate >= requiredMass;
        if (now == pressed) return;
        pressed = now;
        (pressed ? onPressed : onReleased).Invoke();
    }
}
EOF
cat > Assets/Scripts/Door.cs <<'EOF'
using UnityEngine;

public class Door : MonoBehaviour
{
    [SerializeField] Vector3 openOffset = new Vector3(0f, 3f, 0f);
    [SerializeField] float openSpeed = 2f;

    Vector3 closedPosition;
    bool open;

    void Start() => closedPosition = transform.position;

    public void Open() => open = true;
    public void Close() => open = false;

    void Update()
    {
        var wanted = open ? closedPosition + openOffset : closedPosition;
        transform.position = Vector3.MoveTowards(transform.position, wanted, openSpeed * Time.deltaTime);
    }
}
EOF
cat > Assets/Scripts/Footsteps.cs <<'EOF'
using UnityEngine;

public class Footsteps : MonoBehaviour
{
    [SerializeField] AudioSource source;
    [SerializeField] AudioClip[] clips;
    [SerializeField] float stride = 1.6f;

    Vector3 lastPosition;
    float travelled;

    void Start() => lastPosition = transform.position;

    void Update()
    {
        travelled += Vector3.Distance(transform.position, lastPosition);
        lastPosition = transform.position;
        if (travelled < stride) return;
        travelled = 0f;
        source.PlayOneShot(clips[Random.Range(0, clips.Length)]);
    }
}
EOF
cat > Assets/Scripts/GameBootstrap.cs <<'EOF'
using UnityEngine;

public class GameBootstrap : MonoBehaviour
{
    void Awake()
    {
        Application.targetFrameRate = 144;
        QualitySettings.vSyncCount = 0;
    }
}
EOF
