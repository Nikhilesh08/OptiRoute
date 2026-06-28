// ==========================================
// 1. THE CUSTOM MIN-HEAP (Priority Queue)
// This drops our time complexity from O(V^2) to O((V+E) log V)
// ==========================================
class MinPriorityQueue {
  constructor() {
    this.values = [];
  }

  enqueue(val, priority) {
    this.values.push({ val, priority });
    this.bubbleUp();
  }

  dequeue() {
    const min = this.values[0];
    const end = this.values.pop();
    if (this.values.length > 0) {
      this.values[0] = end;
      this.sinkDown();
    }
    return min;
  }

  isEmpty() {
    return this.values.length === 0;
  }

  // Helper: Moves smaller priorities to the top of the tree
  bubbleUp() {
    let idx = this.values.length - 1;
    const element = this.values[idx];
    while (idx > 0) {
      let parentIdx = Math.floor((idx - 1) / 2);
      let parent = this.values[parentIdx];
      if (element.priority >= parent.priority) break;
      this.values[parentIdx] = element;
      this.values[idx] = parent;
      idx = parentIdx;
    }
  }

  // Helper: Restores tree balance after extracting the minimum
  sinkDown() {
    let idx = 0;
    const length = this.values.length;
    const element = this.values[0];
    while (true) {
      let leftChildIdx = 2 * idx + 1;
      let rightChildIdx = 2 * idx + 2;
      let leftChild, rightChild;
      let swap = null;

      if (leftChildIdx < length) {
        leftChild = this.values[leftChildIdx];
        if (leftChild.priority < element.priority) {
          swap = leftChildIdx;
        }
      }
      if (rightChildIdx < length) {
        rightChild = this.values[rightChildIdx];
        if (
          (swap === null && rightChild.priority < element.priority) ||
          (swap !== null && rightChild.priority < leftChild.priority)
        ) {
          swap = rightChildIdx;
        }
      }
      if (swap === null) break;
      this.values[idx] = this.values[swap];
      this.values[swap] = element;
      idx = swap;
    }
  }
}

// ==========================================
// 2. THE OPTIMIZED DIJKSTRA ALGORITHM
// ==========================================
export const findShortestPath = (nodes, edges, startId, endId) => {
  const adjacencyList = {};

  // 1. Build Adjacency List
  nodes.forEach((node) => {
    adjacencyList[node.osmId] = [];
  });

  // Build Adjacency with Traffic-Weighted Costs
  edges.forEach((edge) => {
    const penalty =
      edge.trafficLevel > 0.7 ? 2.0 : edge.trafficLevel > 0.3 ? 0.5 : 0.0;
    const cost = edge.distance * (1 + penalty);

    if (adjacencyList[edge.source] && adjacencyList[edge.target]) {
      adjacencyList[edge.source].push({ node: edge.target, weight: cost });
      adjacencyList[edge.target].push({ node: edge.source, weight: cost });
    }
  });

  // 2. Initialize State
  const distances = {};
  const previous = {};
  const visitedOrder = [];

  // Initialize our new blazing fast Priority Queue
  const pq = new MinPriorityQueue();

  nodes.forEach((node) => {
    distances[node.osmId] = Infinity;
    previous[node.osmId] = null;
  });

  distances[startId] = 0;
  pq.enqueue(startId, 0); // Start searching here

  // 3. Traverse the Graph (The Optimized Loop)
  while (!pq.isEmpty()) {
    // Instantly grab the closest node in O(1) time
    const { val: currNode, priority: currentDist } = pq.dequeue();

    // Optimization: If we already found a shorter path to this node, skip it
    if (currentDist > distances[currNode]) continue;

    visitedOrder.push(currNode);

    // If we reached the target, stop searching
    if (currNode === endId) break;

    // Check neighbors
    for (const neighbor of adjacencyList[currNode]) {
      const alt = distances[currNode] + neighbor.weight;

      // If we found a faster path to the neighbor
      if (alt < distances[neighbor.node]) {
        distances[neighbor.node] = alt;
        previous[neighbor.node] = currNode;

        // Throw it into the priority queue to be sorted automatically
        pq.enqueue(neighbor.node, alt);
      }
    }
  }

  // 4. Backtrack to build the final route
  const path = [];
  let u = endId;
  while (u !== null) {
    path.unshift(u);
    u = previous[u];
  }

  return { path, visitedOrder, totalDistance: distances[endId] };
};
