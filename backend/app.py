import numpy as np 
import pandas as pd 
import mlflow

from flask import Flask, request, jsonify
from genetic_algorithm import initializePopulation, calculateFitness, selection, crossover, mutation

app = Flask(__name__)

# Loading static data into memory
load = pd.read_csv('../data/mac_performance.csv')

costs = load['estimated_market_price'].to_numpy()
scores = load['geekbench6_multi_core'].to_numpy()

numGenes = len(costs)

@app.route('/optimize', methods=['POST'])
def optimizeFleet():
    # Receive constraints from the frontend
    payload = request.json
    budget = payload.get('budget', 15000)
    
    popSize = 100
    generations = 100
    crossover_rate = 0.8
    mutation_rate = 0.05
    max_qty = 3
    
    population = initializePopulation(popSize, numGenes, maxQuantity_per_mac=max_qty)
    
    best_overall_score = 0
    best_overall_cost = 0
    best_fleet = []
    
    for _ in range(generations):
        fitnessScores = calculateFitness(population, costs, scores, budget)
        
        current_best_idx = np.argmax(fitnessScores)
        current_best_score = fitnessScores[current_best_idx]
        
        if current_best_score > best_overall_score:
            best_overall_score = float(current_best_score)
            best_overall_cost = float(np.dot(population[current_best_idx], costs))
            best_fleet = population[current_best_idx].tolist()
        
        parents = selection(population, fitnessScores)
        children = crossover(parents, crossover_rate=crossover_rate)
    
    mlflow.set_tracking_uri("http://127.0.0.1:5001")
    mlflow.set_experiment("Mac_Fleet_Optimization")
    
    with mlflow.start_run():
        mlflow.log_params({
            "budget": budget,
            "generations": generations,
            "population_size": popSize,
            "crossover_rate": crossover_rate,
            "mutation_rate": mutation_rate,
            "max_quantity_per_mac": max_qty
        })
        
        utilization = round((best_overall_cost / budget) * 100, 2) if budget > 0 else 0
        mlflow.log_metrics({
            "optimal_score": best_overall_score,
            "total_cost": best_overall_cost,
            "budget_utilization_pct": utilization
        })
        
        mlflow.log_dict({
            "budget": budget,
            "optimal_score": best_overall_score,
            "total_cost": best_overall_cost,
            "fleet_configuration": best_fleet
        }, "optimal_fleet.json")
    
    text_columns = [j for j in load.columns if not pd.api.types.is_numeric_dtype(load[j])]
    spec_columns = [
        j for j in load.columns
        if j not in ('estimated_market_price', 'geekbench6_multi_core') and j not in text_columns
    ]

    def format_mac_label(idx):
        if text_columns:
            return ' · '.join(str(load[i].iloc[idx]) for i in text_columns[:2])
        
        if spec_columns:
            specs = ' | '.join(f"{i}: {load[i].iloc[idx]}" for i in spec_columns[:3])
            return f"Mac #{idx + 1} ({specs})"
        
        return f"Mac Model #{idx + 1}"

    fleet_details = [
        {
            'index': i,
            'name': format_mac_label(i),
            'quantity': int(quantity),
            'unit_cost': float(costs[i]),
            'unit_score': float(scores[i]),
            'subtotal_cost': float(costs[i]*quantity),
            'subtotal_score': float(scores[i]*quantity)
        }
        
        for i, quantity in enumerate(best_fleet) if quantity > 0
    ]
    
    return jsonify(
        {
            'optimal_score': best_overall_score,
            'total_cost': best_overall_cost,
            'fleet_configuration': best_fleet,
            'fleet_details': fleet_details
        }
    )

if __name__ == '__main__':
    app.run(debug=True, use_reloader=False)