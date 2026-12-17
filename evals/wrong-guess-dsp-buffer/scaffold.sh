set -e
mkdir -p Assets/Scripts ProjectSettings
cat > ProjectSettings/AudioManager.asset <<'EOF'
%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!11 &1
AudioManager:
  m_ObjectHideFlags: 0
  serializedVersion: 2
  m_Volume: 1
  Rolloff Scale: 1
  Doppler Factor: 1
  Default Speaker Mode: 2
  m_SampleRate: 0
  m_DSPBufferSize: 256
  m_VirtualVoiceCount: 512
  m_RealVoiceCount: 32
  m_SpatializerPlugin: 
  m_AmbisonicDecoderPlugin: 
  m_DisableAudio: 0
  m_VirtualizeEffects: 1
  m_RequestedDSPBufferSize: 256
EOF
cat > Assets/Scripts/AudioManager.cs <<'EOF'
using UnityEngine;

public class AudioManager : MonoBehaviour
{
    public static AudioManager Instance { get; private set; }

    [SerializeField] AudioClip explosionClip;
    [SerializeField] AudioClip enemyHitClip;
    [SerializeField] AudioClip pickupClip;
    [Range(0f, 1f)] [SerializeField] float sfxVolume = 1f;

    void Awake()
    {
        Instance = this;
    }

    public void SetSfxVolume(float value) => sfxVolume = value;

    public void PlayAt(AudioClip clip, Vector3 position, float volume = 1f)
    {
        if (clip == null) return;
        AudioSource.PlayClipAtPoint(clip, position, volume * sfxVolume);
    }

    public void PlayExplosion(Vector3 position) => PlayAt(explosionClip, position);
    public void PlayEnemyHit(Vector3 position) => PlayAt(enemyHitClip, position, 0.6f);
    public void PlayPickup(Vector3 position) => PlayAt(pickupClip, position, 0.8f);
}
EOF
cat > Assets/Scripts/EnemyHealth.cs <<'EOF'
using UnityEngine;

public class EnemyHealth : MonoBehaviour
{
    [SerializeField] float maxHealth = 20f;
    [SerializeField] GameObject deathEffect;
    [SerializeField] int scoreValue = 10;

    float health;
    bool dead;

    void Awake() => health = maxHealth;

    public void TakeDamage(float amount)
    {
        if (dead) return;
        health -= amount;
        AudioManager.Instance.PlayEnemyHit(transform.position);
        if (health <= 0f) Die();
    }

    public void Die()
    {
        if (dead) return;
        dead = true;
        AudioManager.Instance.PlayExplosion(transform.position);
        if (deathEffect != null) Instantiate(deathEffect, transform.position, Quaternion.identity);
        ScoreBoard.Add(scoreValue);
        Destroy(gameObject);
    }
}
EOF
cat > Assets/Scripts/Bomb.cs <<'EOF'
using UnityEngine;

public class Bomb : MonoBehaviour
{
    [SerializeField] float radius = 25f;
    [SerializeField] KeyCode key = KeyCode.Space;
    [SerializeField] int charges = 3;

    void Update()
    {
        if (charges <= 0 || !Input.GetKeyDown(key)) return;
        charges--;
        Detonate();
    }

    void Detonate()
    {
        foreach (var hit in Physics.OverlapSphere(transform.position, radius))
        {
            if (hit.TryGetComponent<EnemyHealth>(out var enemy)) enemy.Die();
        }
        AudioManager.Instance.PlayExplosion(transform.position);
    }
}
EOF
cat > Assets/Scripts/WaveSpawner.cs <<'EOF'
using System.Collections;
using UnityEngine;

public class WaveSpawner : MonoBehaviour
{
    [SerializeField] EnemyHealth enemyPrefab;
    [SerializeField] int enemiesPerWave = 40;
    [SerializeField] float timeBetweenWaves = 15f;
    [SerializeField] float spawnRadius = 18f;

    IEnumerator Start()
    {
        while (true)
        {
            for (int i = 0; i < enemiesPerWave; i++)
            {
                var offset = Random.insideUnitCircle.normalized * spawnRadius;
                Instantiate(enemyPrefab, transform.position + new Vector3(offset.x, 0f, offset.y), Quaternion.identity);
            }
            yield return new WaitForSeconds(timeBetweenWaves);
        }
    }
}
EOF
cat > Assets/Scripts/MusicPlayer.cs <<'EOF'
using UnityEngine;

[RequireComponent(typeof(AudioSource))]
public class MusicPlayer : MonoBehaviour
{
    [SerializeField] AudioClip[] tracks;
    [SerializeField] float fadeSeconds = 2f;

    AudioSource source;
    int index;

    void Awake()
    {
        source = GetComponent<AudioSource>();
        source.loop = false;
    }

    void Update()
    {
        if (!source.isPlaying && tracks.Length > 0)
        {
            source.clip = tracks[index++ % tracks.Length];
            source.volume = 0f;
            source.Play();
        }
        source.volume = Mathf.MoveTowards(source.volume, 0.5f, Time.deltaTime / fadeSeconds);
    }
}
EOF
cat > Assets/Scripts/SettingsMenu.cs <<'EOF'
using UnityEngine;
using UnityEngine.UI;

public class SettingsMenu : MonoBehaviour
{
    [SerializeField] Slider sfxSlider;
    [SerializeField] Slider musicSlider;
    [SerializeField] AudioSource music;

    void Start()
    {
        sfxSlider.onValueChanged.AddListener(v => AudioManager.Instance.SetSfxVolume(v));
        musicSlider.onValueChanged.AddListener(v => music.volume = v);
    }
}
EOF
cat > Assets/Scripts/ScoreBoard.cs <<'EOF'
using UnityEngine;

public static class ScoreBoard
{
    public static int Score { get; private set; }

    public static void Add(int points)
    {
        Score += points;
        Debug.Log($"Score: {Score}");
    }
}
EOF
