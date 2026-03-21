//
//  FetalDevelopmentView.swift
//  PregnancyTrackerApp
//
//  Created on 2024.
//

import SwiftUI

struct FetalDevelopmentView: View {
    @EnvironmentObject var pregnancyData: PregnancyDataManager
    @State private var selectedWeek: Int?
    
    var body: some View {
        NavigationView {
            VStack {
                if let currentWeeks = pregnancyData.pregnancyData?.currentWeeks {
                    Text("Текущая неделя: \(currentWeeks + 1)")
                        .font(.headline)
                        .padding()
                        .background(Color.pink.opacity(0.2))
                        .cornerRadius(10)
                        .padding()
                }
                
                List {
                    ForEach(FetalDevelopment.sampleData) { development in
                        DevelopmentRowView(development: development)
                            .onTapGesture {
                                selectedWeek = development.week
                            }
                    }
                }
                .sheet(item: $selectedWeek) { week in
                    if let development = FetalDevelopment.sampleData.first(where: { $0.week == week }) {
                        DevelopmentDetailView(development: development)
                    }
                }
            }
            .navigationTitle("Развитие плода")
        }
    }
}

struct DevelopmentRowView: View {
    let development: FetalDevelopment
    
    var body: some View {
        HStack(spacing: 15) {
            VStack(alignment: .center, spacing: 5) {
                Image(systemName: "circle.fill")
                    .font(.title2)
                    .foregroundColor(.pink)
                
                Text("\(development.week) нед.")
                    .font(.caption)
                    .fontWeight(.bold)
            }
            
            VStack(alignment: .leading, spacing: 8) {
                Text("Неделя \(development.week)")
                    .font(.headline)
                
                Text(development.description)
                    .font(.subheadline)
                    .foregroundColor(.gray)
                    .lineLimit(2)
                
                HStack {
                    Label("\(development.sizeCm, specifier: "%.1f") см", systemImage: "ruler.fill")
                        .font(.caption)
                        .foregroundColor(.blue)
                    
                    Spacer()
                    
                    Label("\(development.weightGrams, specifier: "%.0f") г", systemImage: "scalemass.fill")
                        .font(.caption)
                        .foregroundColor(.green)
                }
                
                HStack {
                    Image(systemName: "leaf.fill")
                        .font(.caption)
                        .foregroundColor(.green)
                    Text("Размер с: \(development.fruitComparison)")
                        .font(.caption)
                        .fontWeight(.medium)
                }
            }
        }
        .padding(.vertical, 8)
    }
}

struct DevelopmentDetailView: View {
    let development: FetalDevelopment
    @Environment(\.dismiss) var dismiss
    
    var body: some View {
        NavigationView {
            ScrollView {
                VStack(spacing: 30) {
                    // Иконка недели
                    ZStack {
                        Circle()
                            .fill(Color.pink.opacity(0.2))
                            .frame(width: 150, height: 150)
                        
                        VStack(spacing: 10) {
                            Text("\(development.week)")
                                .font(.system(size: 60, weight: .bold, design: .rounded))
                                .foregroundColor(.pink)
                            Text("недель")
                                .font(.title3)
                                .foregroundColor(.gray)
                        }
                    }
                    .padding()
                    
                    // Описание развития
                    VStack(alignment: .leading, spacing: 15) {
                        Text("Описание развития")
                            .font(.title2)
                            .fontWeight(.bold)
                        
                        Text(development.description)
                            .font(.body)
                            .lineSpacing(5)
                            .padding()
                            .background(Color.gray.opacity(0.1))
                            .cornerRadius(10)
                    }
                    .padding(.horizontal)
                    
                    // Физические параметры
                    VStack(alignment: .leading, spacing: 15) {
                        Text("Физические параметры")
                            .font(.title2)
                            .fontWeight(.bold)
                        
                        HStack(spacing: 30) {
                            VStack {
                                Image(systemName: "ruler.fill")
                                    .font(.title)
                                    .foregroundColor(.blue)
                                Text("Длина")
                                    .font(.caption)
                                Text("\(development.sizeCm, specifier: "%.1f") см")
                                    .font(.title2)
                                    .fontWeight(.bold)
                            }
                            
                            VStack {
                                Image(systemName: "scalemass.fill")
                                    .font(.title)
                                    .foregroundColor(.green)
                                Text("Вес")
                                    .font(.caption)
                                Text("\(development.weightGrams, specifier: "%.0f") г")
                                    .font(.title2)
                                    .fontWeight(.bold)
                            }
                        }
                        .frame(maxWidth: .infinity)
                        .padding()
                        .background(Color.white)
                        .cornerRadius(15)
                        .shadow(color: Color.black.opacity(0.1), radius: 5, x: 0, y: 2)
                    }
                    .padding(.horizontal)
                    
                    // Сравнение с фруктом
                    VStack(alignment: .leading, spacing: 15) {
                        Text("Размер с фрукт")
                            .font(.title2)
                            .fontWeight(.bold)
                        
                        HStack {
                            Image(systemName: "leaf.fill")
                                .font(.largeTitle)
                                .foregroundColor(.green)
                            
                            Text(development.fruitComparison)
                                .font(.title)
                                .fontWeight(.semibold)
                        }
                        .padding()
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .background(Color.green.opacity(0.1))
                        .cornerRadius(10)
                    }
                    .padding(.horizontal)
                    
                    Spacer()
                }
                .padding(.top)
            }
            .navigationTitle("Неделя \(development.week)")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .navigationBarTrailing) {
                    Button("Готово") {
                        dismiss()
                    }
                }
            }
        }
    }
}

#Preview {
    FetalDevelopmentView()
        .environmentObject(PregnancyDataManager())
}
