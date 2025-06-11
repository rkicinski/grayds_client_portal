
import { ReportData } from "@/types/report";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Square, X } from "lucide-react";

interface HazardsRisksProps {
  report: ReportData;
}

export function HazardsRisks({ report }: HazardsRisksProps) {
  const fields = report.fields;
  
  // Physical hazards
  const physicalHazards = [
    { name: "Crane on site", value: fields["Crane on site"] },
    { name: "Confined Space", value: fields["Confined Space"] },
    { name: "Electrical work", value: fields["Electrical work"] },
    { name: "Fire hazard", value: fields["Fire hazard"] },
    { name: "Heavy Equipment", value: fields["Heavy Equipment"] },
    { name: "Pinch points and safe lifting", value: fields["Pinch points and safe lifting"] },
    { name: "Trenches", value: fields["Trenches"] },
    { name: "Tower work (elevated work)", value: fields["Tower work (elevated work)"] },
    { name: "Silica PPE", value: fields["Silica PPE"] },
    { name: "Slip, trips or falls", value: fields["Slip, trips or falls"] },
    { name: "Vehicle | Construction traffic", value: fields["Vehicle | Construction traffic"] },
    { name: "Tower demolition safety", value: fields["Tower demolition safety"] }
  ];
  
  // Safety program
  const safetyProgram = [
    { name: "Construction Sign at Gate", value: fields["Construction Sign at Gate"] },
    { name: "Hoisting Permit", value: fields["Hoisting Permit"] },
    { name: "Hot Work Permit", value: fields["Hot Work Permit"] },
    { name: "Lockout / Tagout", value: fields["Lockout / Tagout"] },
    { name: "Other", value: fields["Other"], isText: true },
    { name: "Tailgate Meeting", value: fields["Tailgate Meeting"] }
  ];
  
  // Personal health risks
  const personalHealthRisks = [
    { name: "Chemical Exposure", value: fields["Chemical Exposure"] },
    { name: "Cold Stress", value: fields["Cold Stress"] },
    { name: "EME / RF", value: fields["EME / RF"] },
    { name: "Heat Stress / Heat Stroke", value: fields["Heat Stress / Heat Stroke"] },
    { name: "High Noise (>85 dB)", value: fields["High Noise (>85 dB)"] },
    { name: "Lifting hazards", value: fields["Lifting hazards"] }
  ];
  
  // PPE and monitoring
  const ppeMonitoring = [
    { name: "Climbing harness", value: fields["Climbing harness"] },
    { name: "Hard Hats", value: fields["Hard Hats"] },
    { name: "Mask", value: fields["Mask"] },
    { name: "Safety boots", value: fields["Safety boots"] },
    { name: "Safety gloves", value: fields["Safety gloves"] }
  ];

  const renderCheckmark = (value: boolean | undefined) => {
    if (value === true) {
      return <X className="h-5 w-5 text-black" />;
    } 
    return <Square className="h-5 w-5 text-gray-400" />;
  };

  return (
    <>
      <Card className="mb-4">
        <CardHeader>
          <CardTitle className="text-primary">Physical Hazards and Risks</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {physicalHazards.map((hazard, index) => (
              <div key={index} className="flex items-center gap-2">
                {renderCheckmark(hazard.value)}
                <span>{hazard.name}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="mb-4">
        <CardHeader>
          <CardTitle className="text-primary">Safety Program / Crew Training</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {safetyProgram.map((item, index) => (
              <div key={index} className="flex items-center gap-2">
                {item.isText ? (
                  <div className="flex flex-col">
                    <span>{item.name}</span>
                    <span className="text-sm text-muted-foreground">{item.value || "n/a"}</span>
                  </div>
                ) : (
                  <>
                    {renderCheckmark(item.value as boolean)}
                    <span>{item.name}</span>
                  </>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="mb-4">
        <CardHeader>
          <CardTitle className="text-primary">Personal Health Risks</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {personalHealthRisks.map((risk, index) => (
              <div key={index} className="flex items-center gap-2">
                {renderCheckmark(risk.value)}
                <span>{risk.name}</span>
              </div>
            ))}
          </div>
          
          <div className="mt-4">
            <div className="text-sm font-medium">Notes</div>
            <div className="mt-1 p-2 bg-gray-50 rounded">
              {fields.Notes || "some notes"}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-primary">PPE and Personal Monitoring Equipment</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
            {ppeMonitoring.map((item, index) => (
              <div key={index} className="flex items-center gap-2">
                {renderCheckmark(item.value)}
                <span>{item.name}</span>
              </div>
            ))}
          </div>
          
          <div className="mt-4">
            <div className="text-sm font-medium">After Inspection, Initial Here</div>
            <div className="mt-1 font-bold">
              {fields["After Inspection, Initial Here"] || "ET"}
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
