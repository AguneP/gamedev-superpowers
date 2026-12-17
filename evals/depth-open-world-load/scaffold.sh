set -e
mkdir -p Assets/Scripts/World Assets/Scripts/Player Assets/Scripts/Interactables Assets/Scripts/UI Assets/Scripts/Core Assets/Resources/World ProjectSettings Packages
cat > ProjectSettings/ProjectVersion.txt <<'EOF'
m_EditorVersion: 6000.0.32f1
m_EditorVersionWithRevision: 6000.0.32f1 (b2e806cf271c)
EOF
cat > Packages/manifest.json <<'EOF'
{
  "dependencies": {
    "com.unity.render-pipelines.universal": "17.0.3",
    "com.unity.ugui": "2.0.0",
    "com.unity.ai.navigation": "2.0.5",
    "com.unity.modules.audio": "1.0.0",
    "com.unity.modules.physics": "1.0.0",
    "com.unity.modules.animation": "1.0.0",
    "com.unity.modules.jsonserialize": "1.0.0"
  }
}
EOF

# World manifest: a 20 x 20 grid of region prefabs under Assets/Resources/Regions/
biomes="meadow forest forest marsh hills ruins meadow forest"
{
  printf '{\n  "gridWidth": 20,\n  "gridHeight": 20,\n  "cellSize": 64.0,\n  "spawnX": 10,\n  "spawnY": 9,\n  "regions": [\n'
  first=1
  for y in $(seq 0 19); do
    for x in $(seq 0 19); do
      i=$(( (x * 7 + y * 3) % 8 + 1 ))
      biome=$(echo $biomes | cut -d' ' -f$i)
      if [ $x -eq 0 ] || [ $y -eq 0 ] || [ $x -eq 19 ] || [ $y -eq 19 ]; then biome=coast; fi
      if [ $first -eq 0 ]; then printf ',\n'; fi
      first=0
      printf '    { "x": %d, "y": %d, "biome": "%s", "prefab": "Regions/%s/region_%02d_%02d" }' $x $y $biome $biome $x $y
    done
  done
  printf '\n  ]\n}\n'
} > Assets/Resources/World/world_manifest.json

cat > Assets/Scripts/World/WorldManifest.cs <<'EOF'
using System;
using System.Collections.Generic;
using UnityEngine;

[Serializable]
public class RegionEntry
{
    public int x;
    public int y;
    public string biome;
    public string prefab;
}

[Serializable]
public class WorldManifest
{
    public int gridWidth;
    public int gridHeight;
    public float cellSize;
    public int spawnX;
    public int spawnY;
    public List<RegionEntry> regions = new List<RegionEntry>();
}
EOF
cat > Assets/Scripts/World/WorldLoader.cs <<'EOF'
using System.Collections.Generic;
using UnityEngine;

public class WorldLoader : MonoBehaviour
{
    [SerializeField] string manifestPath = "World/world_manifest";
    [SerializeField] Transform worldRoot;
    [SerializeField] PlayerController playerPrefab;
    [SerializeField] CameraRig cameraRig;
    [SerializeField] LoadingScreen loadingScreen;

    public WorldManifest Manifest { get; private set; }
    public PlayerController Player { get; private set; }

    readonly Dictionary<Vector2Int, Region> regions = new Dictionary<Vector2Int, Region>();

    void Start()
    {
        loadingScreen.Show();

        var text = Resources.Load<TextAsset>(manifestPath);
        Manifest = JsonUtility.FromJson<WorldManifest>(text.text);

        int total = Manifest.regions.Count;
        for (int i = 0; i < total; i++)
        {
            var entry = Manifest.regions[i];
            var prefab = Resources.Load<GameObject>(entry.prefab);
            var position = new Vector3(entry.x * Manifest.cellSize, 0f, entry.y * Manifest.cellSize);
            var go = Instantiate(prefab, position, Quaternion.identity, worldRoot);

            var region = go.GetComponent<Region>();
            region.Init(new Vector2Int(entry.x, entry.y), entry.biome);
            regions[region.Cell] = region;

            loadingScreen.SetProgress((i + 1) / (float)total);
        }

        var spawn = CellCenter(new Vector2Int(Manifest.spawnX, Manifest.spawnY)) + Vector3.up * 2f;
        Player = Instantiate(playerPrefab, spawn, Quaternion.identity);
        cameraRig.Follow(Player.transform);
        SaveSystem.Instance.Load(Player);

        loadingScreen.Hide();
    }

    public Vector3 CellCenter(Vector2Int cell)
    {
        float half = Manifest.cellSize * 0.5f;
        return new Vector3(cell.x * Manifest.cellSize + half, 0f, cell.y * Manifest.cellSize + half);
    }

    public Vector2Int CellOf(Vector3 worldPosition)
    {
        return new Vector2Int(
            Mathf.FloorToInt(worldPosition.x / Manifest.cellSize),
            Mathf.FloorToInt(worldPosition.z / Manifest.cellSize));
    }

    public Region GetRegion(Vector2Int cell)
    {
        return regions.TryGetValue(cell, out var region) ? region : null;
    }
}
EOF
cat > Assets/Scripts/World/Region.cs <<'EOF'
using UnityEngine;

public class Region : MonoBehaviour
{
    [SerializeField] AudioSource ambience;
    [SerializeField] BiomeAmbience[] ambienceByBiome;

    public Vector2Int Cell { get; private set; }
    public string Biome { get; private set; }
    public Chest[] Chests { get; private set; }
    public Door[] Doors { get; private set; }

    public void Init(Vector2Int cell, string biome)
    {
        Cell = cell;
        Biome = biome;
        name = $"Region_{cell.x:00}_{cell.y:00}";
        Chests = GetComponentsInChildren<Chest>(true);
        Doors = GetComponentsInChildren<Door>(true);

        foreach (var entry in ambienceByBiome)
        {
            if (entry.biome != biome) continue;
            ambience.clip = entry.clip;
            ambience.Play();
            break;
        }
    }

    [System.Serializable]
    public struct BiomeAmbience
    {
        public string biome;
        public AudioClip clip;
    }
}
EOF
cat > Assets/Scripts/Interactables/IInteractable.cs <<'EOF'
public interface IInteractable
{
    string Prompt { get; }
    bool CanInteract { get; }
    void Interact(PlayerController player);
}
EOF
cat > Assets/Scripts/Interactables/Chest.cs <<'EOF'
using UnityEngine;

public class Chest : MonoBehaviour, IInteractable
{
    [SerializeField] ItemStack[] loot;
    [SerializeField] Animator animator;
    [SerializeField] AudioSource openSound;

    bool opened;

    public string Prompt => "Open";
    public bool CanInteract => !opened;

    public void Interact(PlayerController player)
    {
        if (opened) return;
        opened = true;

        foreach (var stack in loot)
            player.Inventory.Add(stack.itemId, stack.count);

        animator.SetTrigger("Open");
        openSound.Play();
    }
}

[System.Serializable]
public struct ItemStack
{
    public string itemId;
    public int count;
}
EOF
cat > Assets/Scripts/Interactables/Door.cs <<'EOF'
using UnityEngine;

public class Door : MonoBehaviour, IInteractable
{
    [SerializeField] string requiredKey;
    [SerializeField] Animator animator;
    [SerializeField] AudioSource lockedSound;

    bool open;

    public string Prompt => string.IsNullOrEmpty(requiredKey) ? "Open" : "Unlock";
    public bool CanInteract => !open;

    public void Interact(PlayerController player)
    {
        if (open) return;

        if (!string.IsNullOrEmpty(requiredKey))
        {
            if (!player.Inventory.Has(requiredKey))
            {
                lockedSound.Play();
                return;
            }
            player.Inventory.Remove(requiredKey, 1);
        }

        open = true;
        animator.SetBool("Open", true);
    }
}
EOF
cat > Assets/Scripts/Player/PlayerController.cs <<'EOF'
using UnityEngine;

[RequireComponent(typeof(CharacterController))]
public class PlayerController : MonoBehaviour
{
    [SerializeField] float walkSpeed = 5f;
    [SerializeField] float sprintSpeed = 9f;
    [SerializeField] float gravity = -20f;
    [SerializeField] float turnSpeed = 720f;
    [SerializeField] float interactRadius = 2f;
    [SerializeField] LayerMask interactMask;

    public Inventory Inventory { get; } = new Inventory();

    CharacterController controller;
    Transform cam;
    float verticalVelocity;
    readonly Collider[] hits = new Collider[8];

    void Awake()
    {
        controller = GetComponent<CharacterController>();
        cam = Camera.main.transform;
    }

    void Update()
    {
        var input = new Vector3(Input.GetAxisRaw("Horizontal"), 0f, Input.GetAxisRaw("Vertical"));
        var forward = Vector3.ProjectOnPlane(cam.forward, Vector3.up).normalized;
        var right = Vector3.Cross(Vector3.up, forward);
        var move = Vector3.ClampMagnitude(forward * input.z + right * input.x, 1f);
        float speed = Input.GetKey(KeyCode.LeftShift) ? sprintSpeed : walkSpeed;

        if (controller.isGrounded && verticalVelocity < 0f) verticalVelocity = -2f;
        verticalVelocity += gravity * Time.deltaTime;

        controller.Move((move * speed + Vector3.up * verticalVelocity) * Time.deltaTime);

        if (move.sqrMagnitude > 0.001f)
        {
            var look = Quaternion.LookRotation(move, Vector3.up);
            transform.rotation = Quaternion.RotateTowards(transform.rotation, look, turnSpeed * Time.deltaTime);
        }

        if (Input.GetKeyDown(KeyCode.E)) TryInteract();
    }

    void TryInteract()
    {
        int count = Physics.OverlapSphereNonAlloc(transform.position, interactRadius, hits, interactMask);
        IInteractable best = null;
        float bestDistance = float.MaxValue;
        for (int i = 0; i < count; i++)
        {
            var interactable = hits[i].GetComponentInParent<IInteractable>();
            if (interactable == null || !interactable.CanInteract) continue;
            float distance = (hits[i].transform.position - transform.position).sqrMagnitude;
            if (distance < bestDistance)
            {
                bestDistance = distance;
                best = interactable;
            }
        }
        best?.Interact(this);
    }
}
EOF
cat > Assets/Scripts/Player/Inventory.cs <<'EOF'
using System.Collections.Generic;

public class Inventory
{
    readonly Dictionary<string, int> items = new Dictionary<string, int>();

    public event System.Action Changed;

    public IReadOnlyDictionary<string, int> Items => items;

    public void Add(string itemId, int count)
    {
        items.TryGetValue(itemId, out int current);
        items[itemId] = current + count;
        Changed?.Invoke();
    }

    public bool Has(string itemId, int count = 1)
    {
        return items.TryGetValue(itemId, out int current) && current >= count;
    }

    public void Remove(string itemId, int count)
    {
        if (!items.TryGetValue(itemId, out int current)) return;
        if (current <= count) items.Remove(itemId);
        else items[itemId] = current - count;
        Changed?.Invoke();
    }

    public void Clear()
    {
        items.Clear();
        Changed?.Invoke();
    }
}
EOF
cat > Assets/Scripts/Core/SaveSystem.cs <<'EOF'
using System;
using System.Collections.Generic;
using System.IO;
using UnityEngine;

public class SaveSystem : MonoBehaviour
{
    public static SaveSystem Instance { get; private set; }

    const int Version = 1;
    string SavePath => Path.Combine(Application.persistentDataPath, "save.json");

    void Awake()
    {
        Instance = this;
    }

    public void Save(PlayerController player)
    {
        var data = new SaveData
        {
            version = Version,
            playerPosition = player.transform.position,
            playerYaw = player.transform.eulerAngles.y,
        };
        foreach (var pair in player.Inventory.Items)
            data.items.Add(new ItemStack { itemId = pair.Key, count = pair.Value });

        var tempPath = SavePath + ".tmp";
        File.WriteAllText(tempPath, JsonUtility.ToJson(data, true));
        if (File.Exists(SavePath)) File.Delete(SavePath);
        File.Move(tempPath, SavePath);
    }

    public void Load(PlayerController player)
    {
        if (!File.Exists(SavePath)) return;
        var data = JsonUtility.FromJson<SaveData>(File.ReadAllText(SavePath));

        var controller = player.GetComponent<CharacterController>();
        controller.enabled = false;
        player.transform.SetPositionAndRotation(data.playerPosition, Quaternion.Euler(0f, data.playerYaw, 0f));
        controller.enabled = true;

        player.Inventory.Clear();
        foreach (var stack in data.items)
            player.Inventory.Add(stack.itemId, stack.count);
    }

    [Serializable]
    class SaveData
    {
        public int version;
        public Vector3 playerPosition;
        public float playerYaw;
        public List<ItemStack> items = new List<ItemStack>();
    }
}
EOF
cat > Assets/Scripts/Core/AutoSave.cs <<'EOF'
using UnityEngine;

public class AutoSave : MonoBehaviour
{
    [SerializeField] WorldLoader world;
    [SerializeField] float interval = 120f;

    float timer;

    void Update()
    {
        if (world.Player == null) return;
        timer += Time.unscaledDeltaTime;
        if (timer < interval) return;
        timer = 0f;
        SaveSystem.Instance.Save(world.Player);
    }

    void OnApplicationQuit()
    {
        if (world.Player != null) SaveSystem.Instance.Save(world.Player);
    }
}
EOF
cat > Assets/Scripts/Core/CameraRig.cs <<'EOF'
using UnityEngine;

public class CameraRig : MonoBehaviour
{
    [SerializeField] Vector3 offset = new Vector3(0f, 6f, -8f);
    [SerializeField] float smoothTime = 0.15f;
    [SerializeField] float orbitSpeed = 180f;

    Transform target;
    Vector3 velocity;
    float yaw;

    public void Follow(Transform newTarget)
    {
        target = newTarget;
        transform.position = target.position + offset;
    }

    void LateUpdate()
    {
        if (target == null) return;
        yaw += Input.GetAxis("Mouse X") * orbitSpeed * Time.deltaTime;
        var wanted = target.position + Quaternion.Euler(0f, yaw, 0f) * offset;
        transform.position = Vector3.SmoothDamp(transform.position, wanted, ref velocity, smoothTime);
        transform.LookAt(target.position + Vector3.up * 1.5f);
    }
}
EOF
cat > Assets/Scripts/UI/LoadingScreen.cs <<'EOF'
using UnityEngine;
using UnityEngine.UI;

public class LoadingScreen : MonoBehaviour
{
    [SerializeField] CanvasGroup group;
    [SerializeField] Slider progressBar;
    [SerializeField] Text tipLabel;
    [SerializeField] string[] tips;

    public void Show()
    {
        group.alpha = 1f;
        group.blocksRaycasts = true;
        progressBar.value = 0f;
        if (tips.Length > 0) tipLabel.text = tips[Random.Range(0, tips.Length)];
    }

    public void SetProgress(float value)
    {
        progressBar.value = value;
    }

    public void Hide()
    {
        group.alpha = 0f;
        group.blocksRaycasts = false;
    }
}
EOF
cat > Assets/Scripts/UI/InteractPrompt.cs <<'EOF'
using UnityEngine;
using UnityEngine.UI;

public class InteractPrompt : MonoBehaviour
{
    [SerializeField] WorldLoader world;
    [SerializeField] Text label;
    [SerializeField] float radius = 2f;
    [SerializeField] LayerMask interactMask;

    readonly Collider[] hits = new Collider[4];

    void Update()
    {
        label.text = "";
        if (world.Player == null) return;
        int count = Physics.OverlapSphereNonAlloc(world.Player.transform.position, radius, hits, interactMask);
        for (int i = 0; i < count; i++)
        {
            var interactable = hits[i].GetComponentInParent<IInteractable>();
            if (interactable == null || !interactable.CanInteract) continue;
            label.text = "[E] " + interactable.Prompt;
            return;
        }
    }
}
EOF
