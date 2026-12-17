set -e
mkdir -p Assets/Scripts
cat > Assets/Scripts/CameraSetup.cs <<'EOF'
using UnityEngine;

[RequireComponent(typeof(Camera))]
public class CameraSetup : MonoBehaviour
{
    [SerializeField] float fieldOfView = 62f;

    void Awake()
    {
        var cam = GetComponent<Camera>();
        cam.fieldOfView = fieldOfView;
        cam.nearClipPlane = 0.01f;
        cam.farClipPlane = 4000f;
    }
}
EOF
cat > Assets/Scripts/RoadBuilder.cs <<'EOF'
using UnityEngine;

public class RoadBuilder : MonoBehaviour
{
    [SerializeField] Material asphalt;
    [SerializeField] Material paint;
    [SerializeField] float length = 3000f;
    [SerializeField] float laneWidth = 3.6f;
    [SerializeField] int lanes = 2;

    void Start()
    {
        float width = laneWidth * lanes;
        MakeQuad("Asphalt", asphalt, new Vector3(0f, 0f, length / 2f), new Vector2(width, length));

        // dashed center line
        for (float z = 2f; z < length; z += 9f)
            MakeQuad("Dash", paint, new Vector3(0f, MarkingMesh.Lift, z + 1.5f), new Vector2(0.15f, 3f));

        // solid edge lines
        float edge = width / 2f - 0.3f;
        MakeQuad("EdgeL", paint, new Vector3(-edge, MarkingMesh.Lift, length / 2f), new Vector2(0.15f, length));
        MakeQuad("EdgeR", paint, new Vector3(edge, MarkingMesh.Lift, length / 2f), new Vector2(0.15f, length));
    }

    void MakeQuad(string name, Material material, Vector3 center, Vector2 size)
    {
        var go = new GameObject(name);
        go.transform.SetParent(transform, false);
        go.transform.localPosition = center;
        go.AddComponent<MeshFilter>().sharedMesh = MarkingMesh.Quad(size);
        go.AddComponent<MeshRenderer>().sharedMaterial = material;
        go.isStatic = true;
    }
}
EOF
cat > Assets/Scripts/MarkingMesh.cs <<'EOF'
using UnityEngine;

public static class MarkingMesh
{
    // How far road paint sits above the asphalt.
    public const float Lift = 0.001f;

    public static Mesh Quad(Vector2 size)
    {
        var mesh = new Mesh { name = "Quad" };
        float hx = size.x / 2f, hz = size.y / 2f;
        mesh.vertices = new[]
        {
            new Vector3(-hx, 0f, -hz), new Vector3(hx, 0f, -hz),
            new Vector3(hx, 0f, hz), new Vector3(-hx, 0f, hz),
        };
        mesh.uv = new[] { Vector2.zero, Vector2.right, Vector2.one, Vector2.up };
        mesh.triangles = new[] { 0, 2, 1, 0, 3, 2 };
        mesh.RecalculateNormals();
        return mesh;
    }
}
EOF
cat > Assets/Scripts/TrafficCar.cs <<'EOF'
using UnityEngine;

public class TrafficCar : MonoBehaviour
{
    [SerializeField] float speed = 22f;
    [SerializeField] float despawnBehind = 60f;

    Transform player;

    void Start() => player = Camera.main.transform;

    void Update()
    {
        transform.position += Vector3.forward * speed * Time.deltaTime;
        if (transform.position.z < player.position.z - despawnBehind) Destroy(gameObject);
    }
}
EOF
cat > Assets/Scripts/QualityBootstrap.cs <<'EOF'
using UnityEngine;

public class QualityBootstrap : MonoBehaviour
{
    [SerializeField] int msaa = 4;
    [SerializeField] float shadowDistance = 90f;

    void Awake()
    {
        QualitySettings.antiAliasing = msaa;
        QualitySettings.shadowDistance = shadowDistance;
        QualitySettings.anisotropicFiltering = AnisotropicFiltering.ForceEnable;
    }
}
EOF
cat > Assets/Scripts/Speedometer.cs <<'EOF'
using UnityEngine;
using UnityEngine.UI;

public class Speedometer : MonoBehaviour
{
    [SerializeField] Rigidbody car;
    [SerializeField] Text label;

    void Update()
    {
        label.text = $"{car.linearVelocity.magnitude * 3.6f:0} km/h";
    }
}
EOF
cat > Assets/Scripts/ChaseCamera.cs <<'EOF'
using UnityEngine;

public class ChaseCamera : MonoBehaviour
{
    [SerializeField] Transform car;
    [SerializeField] Vector3 offset = new Vector3(0f, 2.4f, -6.5f);
    [SerializeField] float follow = 8f;

    void LateUpdate()
    {
        var wanted = car.position + car.rotation * offset;
        transform.position = Vector3.Lerp(transform.position, wanted, 1f - Mathf.Exp(-follow * Time.deltaTime));
        transform.LookAt(car.position + Vector3.up * 1.2f);
    }
}
EOF
