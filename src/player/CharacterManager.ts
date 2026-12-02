import { CHARACTERS, CharacterId, CharacterSpec } from '../game/GameState';
import { SaveManager } from '../game/SaveManager';

export class CharacterManager {
  private saveManager: SaveManager;

  constructor(saveManager: SaveManager) {
    this.saveManager = saveManager;
  }

  public getAll(): CharacterSpec[] {
    return CHARACTERS;
  }

  public getSelected(): CharacterSpec {
    const id = this.saveManager.getData().selectedCharacter;
    return CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
  }

  public isUnlocked(id: CharacterId): boolean {
    const data = this.saveManager.getData();
    if (data.unlockedCharacters.includes(id)) return true;
    const spec = CHARACTERS.find((c) => c.id === id);
    if (!spec) return false;
    if (spec.unlockMissionRequirement && data.missionsCompletedCount >= spec.unlockMissionRequirement) {
      return true;
    }
    if (spec.unlockDistanceRequirement && data.totalDistance >= spec.unlockDistanceRequirement) {
      return true;
    }
    return false;
  }

  public select(id: CharacterId): boolean {
    if (!this.isUnlocked(id)) return false;
    this.saveManager.update((d) => {
      if (!d.unlockedCharacters.includes(id)) {
        d.unlockedCharacters.push(id);
      }
      d.selectedCharacter = id;
    });
    return true;
  }

  public purchase(id: CharacterId): boolean {
    const spec = CHARACTERS.find((c) => c.id === id);
    if (!spec) return false;
    const data = this.saveManager.getData();
    if (this.isUnlocked(id)) {
      return this.select(id);
    }
    if (data.coins < spec.price) return false;

    this.saveManager.update((d) => {
      d.coins -= spec.price;
      if (!d.unlockedCharacters.includes(id)) {
        d.unlockedCharacters.push(id);
      }
      d.selectedCharacter = id;
    });
    return true;
  }
}
