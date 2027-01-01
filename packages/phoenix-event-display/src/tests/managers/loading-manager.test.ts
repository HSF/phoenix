import { LoadingManager } from '../../managers/loading-manager';

describe('LoadingManager', () => {
  let loadingManager: LoadingManager;

  beforeEach(() => {
    loadingManager = new LoadingManager();
  });

  afterEach(() => {
    loadingManager.reset();
    loadingManager = undefined;
  });

  it('should create an instance', () => {
    expect(loadingManager).toBeTruthy();
  });

  it('keeps the next batch started by a load listener', () => {
    const done = jest.fn();
    loadingManager.addLoadableItem('geometry');
    loadingManager.addLoadListener(() => {
      loadingManager.addLoadableItem('event');
      loadingManager.addLoadListener(done);
    });

    loadingManager.itemLoaded('geometry');
    expect(loadingManager.isCurrentlyLoading()).toBe(true);
    expect(done).not.toHaveBeenCalled();
    loadingManager.itemLoaded('event');
    expect(done).toHaveBeenCalledTimes(1);
    expect(loadingManager.isCurrentlyLoading()).toBe(false);
  });

  it('should call the listeners when all items have loaded', () => {
    const callback = jest.fn();
    loadingManager.addLoadListener(callback);
    loadingManager.addLoadableItem('item');
    loadingManager.itemLoaded('item');
    expect(callback).toHaveBeenCalled();
  });

  it('counts each load in the progress average even when IDs repeat', () => {
    const progress = jest.fn();
    loadingManager.addProgressListener(progress);
    loadingManager.addLoadableItem('single_script');
    loadingManager.addLoadableItem('single_script');
    loadingManager.itemLoaded('single_script');
    expect(progress).toHaveBeenLastCalledWith(50);
    loadingManager.onProgress('single_script', 50);
    expect(progress).toHaveBeenLastCalledWith(75);
    loadingManager.itemLoaded('single_script');
    expect(progress).toHaveBeenLastCalledWith(100);
  });

  it('should call the function when loading of an item progresses', () => {
    const callback = jest.fn();
    loadingManager.addProgressListener(callback);
    loadingManager.addLoadableItem('item');
    loadingManager.onProgress('item', 50);
    expect(callback).toHaveBeenCalled();
  });

  it('should add a listener for when all items have loaded with check if there are any items to load when the listener is added', () => {
    loadingManager.addLoadableItem('item');
    loadingManager.itemLoaded('item');
    const callback = jest.fn();
    loadingManager.addLoadListenerWithCheck(callback);

    loadingManager.addLoadableItem('item2');
    expect(callback).toHaveBeenCalled();
  });

  describe('when an item from before a reset finishes late', () => {
    beforeEach(() => {
      // The previous view starts loading an item, then the view changes
      loadingManager.addLoadableItem('old_item');
      loadingManager.reset();
    });

    it('should still call the listeners once the new items have loaded', () => {
      const callback = jest.fn();
      loadingManager.addLoadableItem('new_item');
      loadingManager.addLoadListener(callback);

      loadingManager.itemLoaded('old_item');
      loadingManager.itemLoaded('new_item');

      expect(callback).toHaveBeenCalledTimes(1);
    });

    it('should still call the listeners if the late item has the same id as a new one', () => {
      const callback = jest.fn();
      loadingManager.addLoadableItem('old_item');
      loadingManager.addLoadableItem('new_item');
      loadingManager.addLoadListener(callback);

      // The new item finishes first, then the late one with the same id
      loadingManager.itemLoaded('old_item');
      loadingManager.itemLoaded('old_item');
      loadingManager.itemLoaded('new_item');

      expect(callback).toHaveBeenCalledTimes(1);
    });

    it('should not report progress for the late item', () => {
      const progressCallback = jest.fn();
      loadingManager.addLoadableItem('new_item');
      loadingManager.addProgressListener(progressCallback);

      loadingManager.itemLoaded('old_item');

      expect(progressCallback).not.toHaveBeenCalled();
    });
  });

  it('should wait for an item added twice to load twice', () => {
    const callback = jest.fn();
    loadingManager.addLoadableItem('item');
    loadingManager.addLoadableItem('item');
    loadingManager.addLoadListener(callback);

    loadingManager.itemLoaded('item');
    expect(callback).not.toHaveBeenCalled();

    loadingManager.itemLoaded('item');
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('should stop reporting loading after reset', () => {
    loadingManager.addLoadableItem('event-file');
    expect(loadingManager.isCurrentlyLoading()).toBe(true);

    loadingManager.reset();

    expect(loadingManager.isCurrentlyLoading()).toBe(false);
  });
});
