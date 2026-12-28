# W5 slot48 独立メモリ保護（非レンダ）
実源: W5 slot48 probe c6a68f90… / config ff62cd64… / GLB c8c44ef8… / 102162tri / 365 logical images / 921600 actual primary-ray owners。1280×720/96spp/seed17/CPU1/既存15灯/元の材質とカメラは不変。正規実出力、既存job ledger、元probe/permit/driverには書かない。

既存FOS6別scene actual A0 kernel ru_maxrss769392KiB、sample768088KiB、B alias kernel576808KiB、sample577348KiB。原V1 HOLDは保存。旧RIMG fixed sales 640×36032sppのBlender内部Peak330.61MiBはOS RSSではなく、W5 720p96sppのRSS上限の証明にならない。既存単一PID monitorの子プロセス見落としを独立改善。4GiB開始、2GiB host reserve、2GiB own aggregate RSS soft stop、/tmp free256MiB、250ms polling、最大1200s、CPU1、既存品質・画像検証そのまま。RSS group合計は共有頁重複を含む保守的上界。独立に個別VmHWM・個別sample峰・wait後ru_maxrssを記録し相互大小関係を仮定しない。cgroup v2 mount rootが可視・有限ならheadroomも同閾値、不可視は明記してkernel hard capを主張しない。/proc実行環境内process group＋session/PPID/起動tickを照合、起動済み自身のgroupのみTERM→KILL、見失い/別sessionに逃げた観測childはHOLD（外部PIDの推測kill禁止）。開始前/実行中の不可視・不正・不足・タイムアウト・異常exitでSTOP/HOLD、原本・部分出力・監視JSONL保持。poll間の急変/OS OOM/SIGKILL/namespace外childを保証できない。システム設定/SWAP/他作業は操作しない。

操作：事前に親の独立actual permitが発行済みの場合だけwatch。guard自身はpermitを発行せず、既存source/probe/permit SHAと実元run.shを再確認。root-only:
1. bash /tmp/w5-slot48-memory-guard-source/run.sh preflight (読み取りのみ、HOLDは開始しない)。
2. 別途4GiB確保しrootがexplicit grant＋permit: run.sh watch <permit path> <sha>。新規monitor dirと既存fresh render dirが必要。どのスケール/画像max/閾値も自動変更しない。
3. child exit0はmemory observation only。既存独立run.sh audit、source graph/owner/PNG structuralとhuman visual別ゲートが必須。フレーム完了計数・品質・動画・全機能を主張しない。

次の別実験として既存RIMG image alias365→16（GIF不使用、現行W5 GLBは原本365）をメモリ削減候補に使うなら、別派生raw/別source binding・同一1280×72096spp actual A0/B/A1 decoded RGB/non-timing PNG chunks exact、source material mapping/階層/ownerマスク/原本全byte保持・独立RSS metricsを全て先に固定。既存640低解像度でのpixel equalityのみを720pへ引き継がない。まずW5原型の実RSSを測る。パッケージ原本やjob SHAを勝手に置換しない。
