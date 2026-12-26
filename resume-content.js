export function defaultResumeCards() {
  return [
    {title:'工作经历', body:'2022.07 – 2022.09　　藤川卫浴｜美工\n负责淘宝电商主图、详情页视觉设计，产出小红书种草推广图文。\n\n2023.03 – 2023.05　　爱你科技｜美工\n负责店铺活动视觉装修，对接运营团队，落地新品上新配套视觉素材。\n\n2023.06 – 2024.06　　倍斯特有限公司｜视觉设计师\n独立完成多品类产品视觉设计，对接销售需求，制作精铺模式商品素材。\n\n2024.06 – 2026.10　　展扬电子商务有限公司｜视觉设计师\n独立负责 Etsy 跨境平台多品类产品视觉，完成产品拍摄、精修、主图、场景图等全套上架视觉物料，适配海外平台审美规范。'},
    {title:'教育经历', body:'请在本地编辑器填写教育经历。'},
    {title:'个人技能', body:'请在本地编辑器填写个人技能。'}
  ];
}
export function resumeCards(content) {
  return Array.isArray(content?.resumeCards) ? content.resumeCards : defaultResumeCards();
}
