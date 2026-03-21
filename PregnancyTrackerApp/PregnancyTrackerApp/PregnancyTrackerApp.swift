//
//  PregnancyTrackerApp.swift
//  PregnancyTrackerApp
//
//  Created on 2024.
//

import SwiftUI

@main
struct PregnancyTrackerApp: App {
    @StateObject private var pregnancyData = PregnancyDataManager()
    
    var body: some Scene {
        WindowGroup {
            ContentView()
                .environmentObject(pregnancyData)
        }
    }
}
