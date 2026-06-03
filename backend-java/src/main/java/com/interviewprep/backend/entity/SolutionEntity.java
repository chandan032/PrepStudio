package com.interviewprep.backend.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "solutions")
public class SolutionEntity {

    @Id
    private String id;

    private String userId;

    @Column(nullable = false)
    private String questionId;

    @Column(columnDefinition = "LONGTEXT")
    private String code;

    private String language;

    @Column(columnDefinition = "TEXT")
    private String notes;

    private String timeComplexity;
    private String spaceComplexity;

    @Column(columnDefinition = "LONGTEXT")
    private String drawing; // Data URL for drawing

    private String createdAt;
    private String updatedAt;

    public SolutionEntity() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getQuestionId() { return questionId; }
    public void setQuestionId(String questionId) { this.questionId = questionId; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public String getTimeComplexity() { return timeComplexity; }
    public void setTimeComplexity(String timeComplexity) { this.timeComplexity = timeComplexity; }

    public String getSpaceComplexity() { return spaceComplexity; }
    public void setSpaceComplexity(String spaceComplexity) { this.spaceComplexity = spaceComplexity; }

    public String getDrawing() { return drawing; }
    public void setDrawing(String drawing) { this.drawing = drawing; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }

    public String getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(String updatedAt) { this.updatedAt = updatedAt; }
}
