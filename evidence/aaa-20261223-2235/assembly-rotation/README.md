# Rigid exact support heading / MSD support refusal
- Actual 2D UI QA on independent snapshot; exact hash in receipt.
- RT with HMN off-center. Request 120° rejected against the MSD body, source unchanged. 210° accepted: rotation from 30° by 180°, parent stored XY unchanged, child's world centre offset (+210.006,+136.258)mm becomes (-210.006,-136.258)mm, child yaw +180°, support/FL/dimensions/type/native source unchanged. A single Undo fully restores authored JSON. No JS error.
- MSD lift tray not admitted as support even when forged counter kind; invalid authored child support normalized away.
- Checks direct grounded support children only; lock/invalid geometry/other floor/walls/core/footprint/peer shadows rejected. Planar final-pose only; no swept-volume, clearance, load/installation, sanitation or opening certification.
