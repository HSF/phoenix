/**
 * Logger for logging event display data
 */
export class InfoLogger {
  /** List that contains all the info logs */
  private infoLoggerList: any[] = [];
  /** Parallel list of formatted timestamps for each entry */
  private timestamps: string[] = [];
  /** Max entries to be shown inside the information panel */
  private maxEntries: number = 10;

  /**
   * Add an entry to the info logger
   * @param data Data of the info log
   * @param label Label of the info log
   */
  add(data: string, label?: string) {
    if (this.infoLoggerList.length > this.maxEntries) {
      this.infoLoggerList.pop();
      this.timestamps.pop();
    }
    this.infoLoggerList.unshift(label ? label + ': ' + data : data);
    this.timestamps.unshift(new Date().toLocaleTimeString());
  }

  /**
   * Get the info logger list being used by the info logger service
   * @returns The info logger list containing log data
   */
  getInfoLoggerList(): any[] {
    return this.infoLoggerList;
  }

  /**
   * Get timestamps aligned by index with `getInfoLoggerList()`.
   * @returns Array of formatted timestamp strings.
   */
  getTimestamps(): string[] {
    return this.timestamps;
  }

  /**
   * Clear all recorded log entries and timestamps in place.
   */
  clear(): void {
    this.infoLoggerList.length = 0;
    this.timestamps.length = 0;
  }
}
